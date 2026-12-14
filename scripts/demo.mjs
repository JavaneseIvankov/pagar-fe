#!/usr/bin/env node
// Runs the whole Pagar stack locally with seeded demo data.
//
//   pnpm demo          clone/update the backend, start it in Docker, start
//                      the frontend dev server; Ctrl+C stops everything
//   pnpm demo:down     remove the backend containers (the data is kept)
//   pnpm demo:reset    remove the backend containers and their data; the
//                      next `pnpm demo` seeds a fresh database
//
// Requirements: Docker (with Compose v2), Git, Node.js and pnpm.
//
// Environment overrides:
//   PAGAR_BE_REF     backend commit, branch or tag (default: PINNED_BE_REF)
//   PAGAR_BE_REPO    backend Git URL
//   PAGAR_BE_DIR     use this existing backend checkout as is (no Git)
//   PAGAR_API_PORT   backend port on 127.0.0.1 (default 8080)
//   PAGAR_DB_PORT    MySQL port on 127.0.0.1 (default 3307)
//   PORT             frontend port (default 3000)

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The backend commit this frontend is tested against. A fixed commit keeps
// the demo reproducible: a later backend change cannot break it unnoticed.
// Bump it after verifying a newer backend (PAGAR_BE_REF=main pnpm demo).
const PINNED_BE_REF = "74e91893183d867b3242c2fa7dddffe4caf02204";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BE_REPO =
  process.env.PAGAR_BE_REPO ??
  "https://github.com/JavaneseIvankov/pagar2026.git";
const BE_REF = process.env.PAGAR_BE_REF ?? PINNED_BE_REF;
const BE_DIR = process.env.PAGAR_BE_DIR
  ? path.resolve(process.env.PAGAR_BE_DIR)
  : path.join(ROOT, ".demo", "pagar-be");
const API_PORT = Number(process.env.PAGAR_API_PORT ?? 8080);
const DB_PORT = Number(process.env.PAGAR_DB_PORT ?? 3307);
const FE_PORT = Number(process.env.PORT ?? 3000);
const COMPOSE_PROJECT = "pagar-demo";
const IS_WINDOWS = process.platform === "win32";

// Local-only accounts created by the backend seeder. They do not exist on
// the live site.
const DEMO_PASSWORD = "password123";
const DEMO_ACCOUNTS = [
  ["Admin", "admin_malang"],
  ["SPPG (dapur)", "sppg_malang"],
  ["Sekolah", "sdn_kauman1"],
  ["Warga", "warga_malang"],
  ["Menunggu persetujuan", "sdn_polowijen"],
];

class DemoError extends Error {}

function log(message) {
  console.log(`\x1b[36m[demo]\x1b[0m ${message}`);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: IS_WINDOWS,
    ...options,
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

function runQuiet(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    shell: IS_WINDOWS,
    ...options,
  });
  return {
    ok: !result.error && result.status === 0,
    stdout: result.stdout?.trim() ?? "",
  };
}

function mustRun(command, args, failure, options) {
  if (run(command, args, options) !== 0) throw new DemoError(failure);
}

function composeArgs(...args) {
  const file = path.join(BE_DIR, "docker-compose.yml");
  const fileArgs = existsSync(file)
    ? ["-f", file, "--project-directory", BE_DIR]
    : [];
  return ["compose", "-p", COMPOSE_PROJECT, ...fileArgs, ...args];
}

const composeEnv = {
  ...process.env,
  PAGAR_API_PORT: String(API_PORT),
  PAGAR_DB_PORT: String(DB_PORT),
  PAGAR_FRONTEND_URL: `http://localhost:${FE_PORT}`,
};

function compose(...args) {
  return run("docker", composeArgs(...args), { env: composeEnv });
}

function checkTools() {
  if (!runQuiet("git", ["--version"]).ok && !process.env.PAGAR_BE_DIR) {
    throw new DemoError(
      "Git was not found. Install it from https://git-scm.com.",
    );
  }
  if (!runQuiet("docker", ["--version"]).ok) {
    throw new DemoError(
      "Docker was not found. Install Docker Desktop or Docker Engine: https://docs.docker.com/get-docker/",
    );
  }
  if (!runQuiet("docker", ["compose", "version"]).ok) {
    throw new DemoError(
      "Docker Compose v2 was not found (`docker compose version` failed).",
    );
  }
  if (!runQuiet("docker", ["info"]).ok) {
    throw new DemoError(
      "Docker is installed but not running, or your user cannot reach it. Start Docker and try again.",
    );
  }
}

function canListen(port, host) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => server.close(() => resolve(true)));
    server.listen(port, host);
  });
}

// Both checks: on macOS a wildcard listener can succeed while another
// process holds the same port on 127.0.0.1.
async function isPortFree(port) {
  return (await canListen(port, "127.0.0.1")) && (await canListen(port));
}

async function checkPorts() {
  const stackRunning =
    runQuiet("docker", [
      "compose",
      "-p",
      COMPOSE_PROJECT,
      "ps",
      "-q",
      "--status",
      "running",
    ]).stdout !== "";
  const ports = [[FE_PORT, "frontend", "PORT"]];
  if (!stackRunning) {
    ports.push(
      [API_PORT, "backend API", "PAGAR_API_PORT"],
      [DB_PORT, "MySQL", "PAGAR_DB_PORT"],
    );
  }
  for (const [port, name, variable] of ports) {
    if (!(await isPortFree(port))) {
      throw new DemoError(
        `Port ${port} (${name}) is already in use. Free it or pick another port, e.g. ${variable}=${port + 10000} pnpm demo`,
      );
    }
  }
}

function gitIn(...args) {
  return runQuiet("git", ["-C", BE_DIR, ...args]);
}

function prepareBackend() {
  if (process.env.PAGAR_BE_DIR) {
    if (!existsSync(path.join(BE_DIR, "docker-compose.yml"))) {
      throw new DemoError(`${BE_DIR} has no docker-compose.yml.`);
    }
    log(`Using the backend in ${BE_DIR} as is.`);
    return;
  }

  if (!existsSync(path.join(BE_DIR, ".git"))) {
    log(`Cloning the backend into ${path.relative(ROOT, BE_DIR)} ...`);
    mkdirSync(BE_DIR, { recursive: true });
    mustRun("git", ["-C", BE_DIR, "init", "-q"], "git init failed.");
    mustRun(
      "git",
      ["-C", BE_DIR, "remote", "add", "origin", BE_REPO],
      "git remote add failed.",
    );
  } else if (gitIn("status", "--porcelain").stdout !== "") {
    throw new DemoError(
      `${BE_DIR} has local changes. Commit or discard them, or point PAGAR_BE_DIR at your own backend checkout.`,
    );
  }

  const head = gitIn("rev-parse", "HEAD").stdout;
  if (head === BE_REF) {
    log(`Backend is at ${BE_REF.slice(0, 7)}.`);
    return;
  }

  log(`Fetching backend ${BE_REF} ...`);
  mustRun(
    "git",
    ["-C", BE_DIR, "fetch", "-q", "--depth", "1", "origin", BE_REF],
    `Could not fetch ${BE_REF} from ${BE_REPO}.`,
  );
  mustRun(
    "git",
    ["-C", BE_DIR, "checkout", "-q", "--detach", "FETCH_HEAD"],
    "git checkout failed.",
  );
}

function startBackend() {
  log(
    "Starting MySQL and the API in Docker. The first run builds the image and seeds the database, which takes a minute or two.",
  );
  if (compose("up", "-d", "--build", "--wait") !== 0) {
    run("docker", composeArgs("logs", "--tail", "40", "api"), {
      env: composeEnv,
    });
    throw new DemoError(
      "The backend did not become healthy. See the logs above.",
    );
  }
}

function installFrontendDependencies() {
  if (existsSync(path.join(ROOT, "node_modules", ".bin"))) return;
  log("Installing frontend dependencies ...");
  mustRun(
    "pnpm",
    ["install", "--frozen-lockfile"],
    "pnpm install failed. Is pnpm installed? See https://pnpm.io/installation",
    { cwd: ROOT },
  );
}

async function waitForFrontend(child) {
  const url = `http://localhost:${FE_PORT}/auth/masuk`;
  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) return false;
    try {
      const response = await fetch(url, { redirect: "manual" });
      if (response.status < 500) return true;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

function printBanner() {
  const width = Math.max(...DEMO_ACCOUNTS.map(([role]) => role.length));
  const lines = [
    "",
    "Pagar is running locally.",
    "",
    `  App:  http://localhost:${FE_PORT}`,
    `  API:  http://127.0.0.1:${API_PORT}/pagar/v1`,
    "",
    `Local demo accounts (password: ${DEMO_PASSWORD}, local database only):`,
    ...DEMO_ACCOUNTS.map(([role, user]) => `  ${role.padEnd(width)}  ${user}`),
    "",
    "Ctrl+C stops the frontend and the backend containers. pnpm demo:reset wipes the demo data.",
    "",
  ];
  console.log(lines.join("\n"));
}

async function up() {
  checkTools();
  await checkPorts();
  prepareBackend();
  installFrontendDependencies();
  startBackend();

  log(`Starting the frontend on port ${FE_PORT} ...`);
  const child = spawn("pnpm", ["dev", "--port", String(FE_PORT)], {
    cwd: ROOT,
    stdio: "inherit",
    shell: IS_WINDOWS,
    env: {
      ...process.env,
      PAGAR_API_BASE_URL: `http://127.0.0.1:${API_PORT}`,
    },
  });

  let stopping = false;
  const stop = (exitCode) => {
    if (stopping) return;
    stopping = true;
    log("Stopping ...");
    if (child.exitCode === null) child.kill("SIGINT");
    compose("stop");
    process.exit(exitCode);
  };
  process.on("SIGINT", () => stop(0));
  process.on("SIGTERM", () => stop(0));
  child.on("exit", (code) => stop(code ?? 0));

  if (await waitForFrontend(child)) {
    printBanner();
  } else if (!stopping) {
    log("The frontend did not start; see the output above.");
    stop(1);
  }
}

function down({ volumes }) {
  checkTools();
  const args = volumes ? ["down", "--volumes"] : ["down"];
  if (compose(...args) !== 0)
    throw new DemoError("docker compose down failed.");
  log(
    volumes
      ? "Removed the backend containers and data. The next `pnpm demo` seeds a fresh database."
      : "Removed the backend containers. The data is kept for the next `pnpm demo`.",
  );
}

async function main() {
  const command = process.argv[2] ?? "up";
  if (command === "up") return up();
  if (command === "down") return down({ volumes: false });
  if (command === "reset") return down({ volumes: true });
  throw new DemoError(`Unknown command "${command}". Use up, down or reset.`);
}

main().catch((error) => {
  console.error(`\x1b[31m[demo]\x1b[0m ${error.message}`);
  process.exit(1);
});

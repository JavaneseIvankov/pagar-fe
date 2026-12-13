// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

const isProduction = process.env.NODE_ENV === "production";

Sentry.init({
  dsn: "https://d101eda1f4ee4fc249412831721da934@o4511146868211712.ingest.de.sentry.io/4511147461574736",

  // Sample 10% of traces in production to stay within free quotas.
  tracesSampleRate: isProduction ? 0.1 : 1,
  // Enable logs to be sent to Sentry
  enableLogs: true,

  // Only record a replay when an error happens, never whole sessions.
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,

  // Enable sending user PII (Personally Identifiable Information)
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/configuration/options/#sendDefaultPii
  sendDefaultPii: true,
});

// Session Replay is the heaviest part of the SDK. Load it from Sentry's CDN
// after startup instead of bundling it, so it is not part of every page load
// served by our host. Errors raised before it loads are still reported, just
// without a replay.
Sentry.lazyLoadIntegration("replayIntegration")
  .then((replayIntegration) => {
    Sentry.addIntegration(replayIntegration());
  })
  .catch(() => {
    // Replay is optional; ignore load failures (offline, ad blockers, CSP).
  });

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

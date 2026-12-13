import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

// AI training/answer crawlers. They bring no visitors and every hit on a
// dynamic page costs hosting quota, so they are kept out entirely.
const BLOCKED_AI_CRAWLERS = [
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-Web",
  "anthropic-ai",
  "CCBot",
  "Google-Extended",
  "Applebot-Extended",
  "Bytespider",
  "PerplexityBot",
  "Amazonbot",
  "meta-externalagent",
  "cohere-ai",
  "Diffbot",
  "ImagesiftBot",
  "Omgilibot",
  "Timpibot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/dashboard",
          "/profil",
          "/tambah-laporan",
          "/auth/session-expired",
          "/auth/reset-kata-sandi",
          // Query-string variants (filters, pagination) are an unbounded
          // crawl space of server-rendered pages.
          "/*?",
        ],
      },
      {
        userAgent: BLOCKED_AI_CRAWLERS,
        disallow: "/",
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}

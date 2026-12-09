import { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/metadata";

/**
 * Paths excluded from crawling across all allowed user agents.
 * Note: /_next/static/ is intentionally NOT disallowed so Googlebot and other
 * rendering crawlers can fetch JS/CSS/fonts; next.config.ts sends
 * X-Robots-Tag: noindex, nofollow on /_next/static/* so chunks are never indexed as pages.
 */
const DISALLOW_PATHS = [
  "/api/",
  "/svc/",
  "/static/",
  "/cdn-cgi/",
  "/_next/data/",
];

const ALLOWED_CRAWLERS = [
  // Major search engines
  "Googlebot",
  "Mediapartners-Google",
  "AdsBot-Google",
  "Bingbot",
  "Yandex",
  "Baiduspider",
  "NaverBot",
  // AI answer engine crawlers (AEO/GEO — allow for citation visibility)
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "Claude-Web",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot",
  "Applebot-Extended",
  "DeepSeekBot",
  "MistralAI-User",
  "cohere-ai",
  "meta-externalagent",
  "meta-externalfetcher",
  "Amazonbot",
  "ora-agent",
  "DuckAssistBot",
  "YouBot",
];

const SEO_TOOLBAR_BOTS = ["AhrefsBot", "SemrushBot", "DataForSeoBot"];

const BLOCKED_CRAWLERS = [
  "MJ12bot",
  "DotBot",
  "BLEXBot",
  "PetalBot",
  "MegaIndex",
  "Bytespider",
];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = SITE_URL;

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOW_PATHS,
      },
      ...ALLOWED_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: DISALLOW_PATHS,
      })),
      ...SEO_TOOLBAR_BOTS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: DISALLOW_PATHS,
        crawlDelay: 10,
      })),
      ...BLOCKED_CRAWLERS.map((userAgent) => ({
        userAgent,
        disallow: "/",
      })),
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

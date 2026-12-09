import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import { locales, retiredLocales } from "../i18n/routing";
import { findAgentPage } from "../lib/agents/site-content";
import { llmsTxt, llmsFullTxt } from "../lib/agents/llms";
import { guides } from "../lib/seo/guides";
import { getOrganizationSchema, getSoftwareApplicationSchema } from "../lib/seo/json-ld";

test("only English locale is active so untranslated noindex duplicates are never built", () => {
  assert.deepEqual(locales, ["en"]);
  assert.deepEqual(retiredLocales, ["es", "fr", "de", "ja", "pt", "ko", "zh"]);
});

test("robots.txt disallows /api/, /svc/, and /cdn-cgi/ for every allowed crawler without blocking /_next/static/", () => {
  const config = robots();
  const rules = Array.isArray(config.rules) ? config.rules : [config.rules];

  const googlebot = rules.find((r) => r.userAgent === "Googlebot");
  assert.ok(googlebot, "missing Googlebot rule");
  const disallow = Array.isArray(googlebot.disallow)
    ? googlebot.disallow
    : googlebot.disallow
      ? [googlebot.disallow]
      : [];

  for (const blocked of ["/api/", "/svc/", "/cdn-cgi/"]) {
    assert.ok(disallow.includes(blocked), `Googlebot must disallow ${blocked}`);
  }
  assert.ok(
    !disallow.includes("/_next/") && !disallow.includes("/_next/static/"),
    "Googlebot must be able to fetch /_next/static/ assets to render pages",
  );

  for (const bot of ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]) {
    const rule = rules.find((r) => r.userAgent === bot);
    assert.ok(rule, `missing AI crawler rule for ${bot}`);
    assert.equal(rule.allow, "/");
  }
});

test("every sitemap URL has a Markdown agent alternate and never lists retired routes", () => {
  const entries = sitemap();
  assert.ok(entries.length >= 50);

  for (const entry of entries) {
    assert.ok(
      entry.url.startsWith("https://www.screenshot-studio.com/"),
      `non-canonical sitemap host: ${entry.url}`,
    );
    const pathname = new URL(entry.url).pathname;
    assert.notEqual(pathname, "/landing", "retired /landing must not appear in sitemap");
    assert.ok(
      findAgentPage(pathname),
      `sitemap route missing from AGENT_PAGES (would 404 on Accept: text/markdown): ${pathname}`,
    );
  }
});

test("curated guides exclude retired thin blogs and keep high-value roundups and specs", () => {
  const slugs = new Set(guides.map((g) => g.slug));
  for (const kept of [
    "instagram-screenshot-size",
    "app-store-screenshot-sizes",
    "how-to-screenshot-a-tweet",
    "how-to-take-and-edit-screenshot",
    "best-free-screenshot-editors-no-watermark",
    "best-free-screenshot-mockup-generators",
    "best-code-to-image-tools",
    "best-free-shots-so-alternatives",
    "best-free-screely-alternatives",
  ]) {
    assert.ok(slugs.has(kept), `expected curated guide ${kept}`);
  }
  for (const retired of [
    "how-to-edit-screenshot-online",
    "how-to-add-text-to-screenshot",
    "how-to-blur-screenshot",
    "how-to-annotate-screenshot",
    "how-to-beautify-screenshots",
    "how-to-animate-screenshots",
    "how-to-make-3d-screenshot",
    "how-to-put-screenshot-in-iphone-mockup",
    "how-to-add-browser-frame-to-screenshot",
  ]) {
    assert.ok(!slugs.has(retired), `retired vague guide must not be active: ${retired}`);
  }
});

test("public/manifest.json only references icon files that actually exist in public/", () => {
  const manifest = JSON.parse(readFileSync("public/manifest.json", "utf8")) as {
    icons: { src: string }[];
  };
  assert.ok(manifest.icons.length > 0);
  for (const icon of manifest.icons) {
    assert.ok(
      existsSync(`public${icon.src}`),
      `manifest.json references missing icon: ${icon.src}`,
    );
  }
});

test("JSON-LD and llms.txt include OpenNook entity disambiguation and drop stale /landing or 8-locale claims", () => {
  const org = getOrganizationSchema();
  const app = getSoftwareApplicationSchema();
  assert.ok(org.disambiguatingDescription.includes("OpenNook"));
  assert.equal(app.isAccessibleForFree, true);
  assert.ok(app.disambiguatingDescription.includes("OpenNook"));

  for (const doc of [llmsTxt, llmsFullTxt]) {
    assert.match(doc, /OpenNook/);
    assert.doesNotMatch(doc, /Available in 8 languages/);
    assert.doesNotMatch(doc, /https:\/\/www\.screenshot-studio\.com\/landing/);
  }
});

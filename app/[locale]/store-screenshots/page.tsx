import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { StoreScreenshotWorkspace } from "@/components/store-screenshots/StoreScreenshotWorkspace";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  MAX_STORE_SLIDES,
  STORE_BACKGROUND_PRESETS,
  STORE_FONT_OPTIONS,
  STORE_OUTPUT_PROFILES,
  STORE_TEMPLATES,
} from "@/lib/store-screenshots/config";
import { LAST_UPDATED_ISO } from "@/lib/seo/changelog";
import { OG_DEFAULTS, SITE_URL } from "@/lib/seo/metadata";
import { STORE_PROJECT_HINT_COOKIE } from "@/lib/store-screenshots/storage";

const IPHONE_PROFILE = STORE_OUTPUT_PROFILES[0];
const PAGE_URL = `${SITE_URL}/store-screenshots`;

export const metadata: Metadata = {
  title: "Free App Store & Google Play Screenshot Maker (2026)",
  description:
    "Free App Store and Google Play screenshot generator in your browser. Six layout templates, editable headlines, device frames, and exact 1320x2868 iPhone 6.9-inch export. No signup, no watermark.",
  keywords: [
    "app store screenshot maker",
    "app store screenshot generator",
    "free app store screenshot generator no signup",
    "google play screenshot generator free",
    "ios screenshot maker",
    "app screenshot template",
    "app store screenshot size 2026",
    "iphone 6.9 screenshot size",
    "app store listing screenshots",
  ],
  openGraph: {
    ...OG_DEFAULTS,
    title: "Free App Store & Google Play Screenshot Maker (2026) - Screenshot Studio",
    description:
      "Build coordinated App Store screenshot sets in your browser. Templates, headlines, device frames, and exact 1320x2868 export. Free, no signup, no watermark.",
    url: "/store-screenshots",
  },
  alternates: {
    canonical: "/store-screenshots",
  },
};

const STORE_SIZES = [
  {
    device: "iPhone 6.9-inch (App Store primary)",
    portrait: "1320 x 2868",
    landscape: "2868 x 1320",
    where: "Built-in default on this page",
  },
  {
    device: "iPhone 6.5-inch",
    portrait: "1284 x 2778",
    landscape: "2778 x 1284",
    where: "Main editor (/editor) App Store preset",
  },
  {
    device: "iPhone 5.5-inch",
    portrait: "1242 x 2208",
    landscape: "2208 x 1242",
    where: "Main editor (/editor) App Store preset",
  },
  {
    device: "iPad Pro 13-inch / 12.9-inch",
    portrait: "2048 x 2732",
    landscape: "2732 x 2048",
    where: "Main editor (/editor) App Store preset",
  },
  {
    device: "Google Play phone (9:16)",
    portrait: "1080 x 1920",
    landscape: "1920 x 1080",
    where: "Main editor (/editor) 9:16 or /resize-image",
  },
  {
    device: "Google Play tablet (16:9)",
    portrait: "1200 x 1920",
    landscape: "1920 x 1200",
    where: "Resize Image (/resize-image)",
  },
] as const;

const faqs = [
  {
    question: "What size should App Store screenshots be in 2026?",
    answer: `Apple's primary iPhone requirement in App Store Connect is ${IPHONE_PROFILE.width} x ${IPHONE_PROFILE.height} pixels (the 6.9-inch portrait display), which Apple automatically scales down for smaller iPhones. Every set you export here renders at exactly ${IPHONE_PROFILE.width} x ${IPHONE_PROFILE.height} so App Store Connect accepts it without resizing.`,
  },
  {
    question: "Can I make Google Play screenshots too?",
    answer:
      "Yes. Google Play accepts 9:16 portrait (1080 x 1920) or 16:9 landscape (1920 x 1080) phone screenshots between 320px and 3840px. You can build a 9:16 set in the main editor (/editor) or resize an exported App Store set to 1080 x 1920 in /resize-image.",
  },
  {
    question: "How many screenshots can I upload to the App Store?",
    answer: `Apple accepts up to 10 screenshots per device size and language (Google Play accepts up to 8 per device type). This editor lets you build a coordinated set of up to ${MAX_STORE_SLIDES} slides in one project.`,
  },
  {
    question: "Are my unreleased app screenshots uploaded anywhere?",
    answer:
      "No. Your screens are read, composed, and rendered locally in your browser. Projects are saved to local storage on your own device, so unreleased UI screens stay private.",
  },
  {
    question: "Can I edit the headline text on each screenshot?",
    answer: `Yes. Every slide has an editable heading and subheading with ${STORE_FONT_OPTIONS.length} font choices, adjustable colors, and ${STORE_BACKGROUND_PRESETS.length} gradient background presets you can override with your own colors.`,
  },
  {
    question: "Do I need to sign up or pay?",
    answer:
      "No. The App Store screenshot maker is 100% free, open source (Apache 2.0), needs no account, and adds no watermark to your exports.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "Screenshot Studio App Store Screenshot Maker",
      url: PAGE_URL,
      applicationCategory: "DesignApplication",
      operatingSystem: "Any (Web Browser)",
      isAccessibleForFree: true,
      dateModified: LAST_UPDATED_ISO,
      description:
        "Free browser-based App Store and Google Play screenshot generator with 6 layout templates, editable headings, device frames, and exact 1320x2868 PNG export.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: [
        "Exact 1320 x 2868 iPhone 6.9-inch App Store Connect PNG export",
        "6 coordinated layout templates (Classic, Hero, Editorial, Offset, Duo, Minimal)",
        `Up to ${MAX_STORE_SLIDES} slides per listing project`,
        "Runs locally in the browser with no signup and no watermark",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "App Store Screenshots", item: PAGE_URL },
      ],
    },
  ],
};

export default async function StoreScreenshotsPage(): Promise<React.JSX.Element> {
  const cookieStore = await cookies();
  const hasSavedProject = cookieStore.get(STORE_PROJECT_HINT_COOKIE)?.value === "1";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <StoreScreenshotWorkspace initialHasSavedProject={hasSavedProject} />

      <section className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-3xl">
          Free App Store &amp; Google Play Screenshot Maker
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Turn raw app screens into a coordinated App Store or Google Play
          listing set. Pick one of six layout templates, drop in your
          screenshots, write a benefit headline for each slide, and export at{" "}
          {IPHONE_PROFILE.width} x {IPHONE_PROFILE.height} pixels—the exact
          iPhone 6.9-inch size App Store Connect expects. Everything renders in
          your browser with no account, no watermark, and no upload of
          unreleased app screens.
        </p>

        <h2 className="mt-10 text-xl font-semibold text-foreground">
          2026 App Store &amp; Google Play screenshot sizes
        </h2>
        <div className="mt-4 overflow-x-auto rounded-2xl ring-1 ring-inset ring-border">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead className="bg-foreground/[0.03] text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Store &amp; device</th>
                <th scope="col" className="px-4 py-3 font-medium">Portrait (px)</th>
                <th scope="col" className="px-4 py-3 font-medium">Landscape (px)</th>
                <th scope="col" className="px-4 py-3 font-medium">Where to export</th>
              </tr>
            </thead>
            <tbody>
              {STORE_SIZES.map((row) => (
                <tr key={row.device} className="border-t border-border">
                  <th scope="row" className="px-4 py-3 font-medium text-foreground">
                    {row.device}
                  </th>
                  <td className="px-4 py-3 text-muted-foreground">{row.portrait}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.landscape}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="mt-10 text-xl font-semibold text-foreground">
          Layout templates
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          {STORE_TEMPLATES.map((template) => (
            <div key={template.id}>
              <dt className="text-sm font-medium text-foreground">
                {template.name}
              </dt>
              <dd className="mt-1 text-sm text-muted-foreground">
                {template.description}
              </dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-10 text-xl font-semibold text-foreground">
          Frequently asked questions
        </h2>
        <Accordion type="single" collapsible className="mt-4">
          {faqs.map((faq) => (
            <AccordionItem key={faq.question} value={faq.question}>
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent>{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <p className="mt-10 text-sm text-muted-foreground">
          See the full{" "}
          <Link href="/guides/app-store-screenshot-sizes" className="underline underline-offset-4">
            2026 App Store &amp; Google Play screenshot sizes guide
          </Link>
          , open the{" "}
          <Link href="/editor" className="underline underline-offset-4">
            screenshot editor
          </Link>{" "}
          for backgrounds and browser mockups, add{" "}
          <Link href="/features/3d-effects" className="underline underline-offset-4">
            3D effects
          </Link>
          , or{" "}
          <Link href="/resize-image" className="underline underline-offset-4">
            resize an image
          </Link>{" "}
          to another store spec.
        </p>
      </section>
    </>
  );
}

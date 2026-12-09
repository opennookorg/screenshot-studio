import type { GuideLink, HowToGuide } from "@/lib/seo/guides";

const EDITOR_CTA: GuideLink = { href: "/editor", label: "Open the free editor" };

const FREE_EDITOR: GuideLink = {
  href: "/free-screenshot-editor",
  label: "Free online screenshot editor",
};
const BEAUTIFIER: GuideLink = {
  href: "/features/screenshot-beautifier",
  label: "Screenshot beautifier",
};
const AUTO_BEAUTIFY: GuideLink = {
  href: "/features/auto-beautify",
  label: "Auto beautify in one click",
};
const SOCIAL: GuideLink = {
  href: "/features/social-media-graphics",
  label: "Social media graphics",
};
const MOCKUPS: GuideLink = { href: "/mockup-generator", label: "Device mockup generator" };
const STORE: GuideLink = {
  href: "/store-screenshots",
  label: "App Store screenshot generator",
};
const TWEET: GuideLink = { href: "/tweet", label: "Tweet to image" };
const CROP: GuideLink = { href: "/crop-image", label: "Crop image" };
const RESIZE: GuideLink = { href: "/resize-image", label: "Resize image" };
const COMPRESS: GuideLink = { href: "/compress-image", label: "Compress image" };
const BLUR: GuideLink = { href: "/blur-image", label: "Blur or redact screenshot" };

const EXPORT_STEP = {
  title: "Export or copy the result",
  body: "Open Save in the top bar, pick PNG, JPEG, or WebP, choose 1x, 2x, or 3x resolution, and download. Copy puts a 2x PNG on your clipboard so you can paste it straight into Slack, Docs, or an email.",
};

const UPLOAD_STEP = {
  title: "Open the editor and add your screenshot",
  body: "Go to www.screenshot-studio.com/editor and paste with Cmd+V (Ctrl+V on Windows), drag the file onto the page, or click to browse. PNG, JPG, and WebP files up to 100MB work, and there is no account to create.",
};

const NO_WATERMARK_FAQ = {
  q: "Will my screenshot have a watermark?",
  a: "No. Every export from Screenshot Studio is clean, at every resolution, with no account and no paid plan.",
};

const PRIVACY_FAQ = {
  q: "Is my screenshot uploaded anywhere?",
  a: "Imported images are edited locally in your browser and drafts stay in browser storage on your device. Only optional export compression or URL capture calls the server, and nothing is stored.",
};

export const howToGuides: HowToGuide[] = [
  {
    kind: "how-to",
    topic: "publish",
    slug: "instagram-screenshot-size",
    title: "How to Post Screenshots on Instagram Without Cropping (2026)",
    metaDescription:
      "Exact Instagram screenshot sizes for 2026 (1080x1350 feed, 1080x1080 square, 1080x1920 Stories/Reels) and how to fit tall phone or wide desktop screenshots without cropping.",
    keywords: [
      "instagram screenshot size",
      "post screenshot on instagram without cropping",
      "screenshot for instagram story",
      "instagram post size",
      "resize screenshot for instagram",
    ],
    answer:
      "Instagram crops screenshots that do not match its aspect ratios. Place the screenshot on a 1080x1350 (4:5) canvas for feed posts, 1080x1080 (1:1) for square posts, 1080x566 (1.91:1) for wide landscape posts, or 1080x1920 (9:16) for Stories and Reels. Screenshot Studio includes all four presets and adds a background with padding so nothing is cut off, with no watermark.",
    cta: EDITOR_CTA,
    steps: [
      UPLOAD_STEP,
      {
        title: "Pick an Instagram size",
        body: "Open the size picker in the top bar and choose Instagram Portrait (1080x1350), Square (1080x1080), Landscape (1080x566), Story, or Reel (both 1080x1920).",
      },
      {
        title: "Fit the screenshot with padding",
        body: "Add padding in the Style section so the whole screenshot sits inside the canvas with background showing around it. Nothing gets cropped.",
      },
      {
        title: "Add a background and a caption",
        body: "Pick a gradient in the BG tab (or click Beautify for an automatic colour match) and add a short headline with Add Text. Keep text away from the top and bottom 250px of Story canvases, where Instagram overlays its UI.",
      },
      EXPORT_STEP,
    ],
    sections: [
      {
        heading: "Instagram screenshot sizes at a glance",
        paragraphs: [
          "These canvas presets are built into Screenshot Studio. Export at 1x for the exact pixel dimensions or 2x for crisp UI text that Instagram scales down cleanly.",
        ],
        table: {
          headers: ["Placement", "Exact pixels", "Aspect ratio", "Best for"],
          rows: [
            ["Feed portrait (recommended)", "1080 x 1350", "4:5", "Phone screenshots, product announcements, carousels"],
            ["Feed square", "1080 x 1080", "1:1", "Code snippets, quotes, tweet cards"],
            ["Feed landscape", "1080 x 566", "1.91:1", "Wide desktop dashboards and browser screenshots"],
            ["Stories and Reels", "1080 x 1920", "9:16", "Full-height mobile UI demos and short launch clips"],
          ],
        },
      },
      {
        heading: "Making phone screenshots work in the feed",
        paragraphs: [
          "A modern iPhone screenshot (roughly 9:19.5) is much taller than Instagram's 4:5 feed limit, so uploading it raw cuts off the top and bottom. Placing it on a 1080x1350 canvas with a matching background keeps the entire UI visible and leaves room for a short headline. For multi-slide carousels, use Add Slide to design every frame at the same size and Export All to download them as a zip.",
        ],
      },
    ],
    faqs: [
      {
        q: "What size should a screenshot be for Instagram?",
        a: "Use 1080x1350 (4:5) for feed posts, 1080x1080 (1:1) for square posts, 1080x566 (1.91:1) for landscape posts, and 1080x1920 (9:16) for Stories and Reels. Screenshot Studio has presets for each.",
      },
      {
        q: "How do I post a screenshot on Instagram without it getting cropped?",
        a: "Place the screenshot on a canvas that already matches Instagram's aspect ratio with padding around it, then upload that image. Because the file already fits Instagram's bounds, nothing is cropped.",
      },
      {
        q: "Can I make an Instagram carousel from screenshots?",
        a: "Yes. Add a slide for each image with Add Slide, design them at 1080x1350, and use Export All to download the complete set as a zip.",
      },
      NO_WATERMARK_FAQ,
    ],
    related: [SOCIAL, RESIZE, AUTO_BEAUTIFY, BEAUTIFIER],
  },
  {
    kind: "how-to",
    topic: "publish",
    slug: "app-store-screenshot-sizes",
    title: "App Store & Google Play Screenshot Sizes (2026 Guide)",
    metaDescription:
      "2026 App Store Connect and Google Play screenshot dimensions (1320x2868 iPhone 6.9-inch, 1284x2778, 2048x2732 iPad, 1080x1920 Android) plus how to generate framed store sets free.",
    keywords: [
      "app store screenshot sizes",
      "iphone app store screenshot sizes 2026",
      "app store screenshot generator",
      "iphone 6.9 screenshot size",
      "google play screenshot sizes",
      "app screenshot maker",
    ],
    answer:
      "In 2026, App Store Connect requires 1320x2868 (or 1290x2796) portrait screenshots for 6.9-inch iPhone displays and scales them down automatically for smaller iPhones, plus 2048x2732 for 13-inch / 12.9-inch iPad displays. Google Play requires 16:9 or 9:16 images (1080x1920 is standard for phones) between 320px and 3840px. Screenshot Studio exports exact 1320x2868 App Store sets for free with no signup or watermark.",
    cta: { href: "/store-screenshots", label: "Make App Store screenshots" },
    steps: [
      {
        title: "Capture clean screens",
        body: "Take screenshots in the iOS Simulator, Android Emulator, or on a test device with realistic demo data, a clean status bar, and no personal notifications.",
      },
      {
        title: "Open the App Store screenshot generator",
        body: "Go to www.screenshot-studio.com/store-screenshots. Output is locked to 1320x2868, the iPhone 6.9-inch portrait size that covers modern iPhone listings.",
      },
      {
        title: "Choose a template",
        body: "Pick Classic, Hero, Editorial, Offset, Duo, or Minimal, then add your screenshots and a benefit-focused headline for each slide.",
      },
      {
        title: "Build a coordinated set",
        body: "Add up to 10 slides. Lead with the two or three screens that show your core value immediately, because App Store search results show the first three portrait screenshots.",
      },
      {
        title: "Export and upload",
        body: "Download all slides as crisp PNGs and upload them to the 6.9-inch iPhone section in App Store Connect (or export 1080x1920 in the main editor for Google Play).",
      },
    ],
    sections: [
      {
        heading: "2026 App Store and Google Play screenshot sizes",
        paragraphs: [
          "Apple updates accepted dimensions when new display sizes ship, so verify App Store Connect Help before final submission. These are the current standard sizes supported across Screenshot Studio.",
        ],
        table: {
          headers: ["Store & device", "Portrait (px)", "Landscape (px)", "Screenshot Studio tool"],
          rows: [
            ["iPhone 6.9-inch (required)", "1320 x 2868", "2868 x 1320", "App Store Maker (/store-screenshots)"],
            ["iPhone 6.5-inch", "1284 x 2778", "2778 x 1284", "Main Editor — App Store preset"],
            ["iPhone 5.5-inch", "1242 x 2208", "2208 x 1242", "Main Editor — App Store preset"],
            ["iPad Pro 13-inch / 12.9-inch", "2048 x 2732", "2732 x 2048", "Main Editor — App Store preset"],
            ["Google Play phone (9:16)", "1080 x 1920", "1920 x 1080", "Main Editor — 9:16 / 16:9 preset"],
            ["Google Play tablet (16:9)", "1200 x 1920", "1920 x 1200", "Resize Image (/resize-image)"],
          ],
        },
      },
      {
        heading: "What converts on the App Store and Google Play",
        paragraphs: [
          "Store screenshots act as billboards in search results, not UI documentation. Each frame should communicate one outcome in five words or fewer, with the app UI underneath as proof.",
        ],
        bullets: [
          "Write headlines as user outcomes (e.g. Track every habit in one tap) instead of internal feature labels.",
          "Size headlines so they stay legible at tiny search-result thumbnail width.",
          "Keep one visual system—same font, background palette, and device scale—across all 5 to 10 slides.",
        ],
      },
    ],
    faqs: [
      {
        q: "What size are iPhone App Store screenshots in 2026?",
        a: "Upload 1320x2868 portrait (6.9-inch display) as your primary iPhone set. App Store Connect automatically scales that set down for 6.7-inch, 6.5-inch, and 6.1-inch iPhones.",
      },
      {
        q: "How many screenshots can I upload to the App Store and Google Play?",
        a: "Apple accepts up to 10 screenshots per device size and language; Google Play accepts up to 8 per device type. Screenshot Studio's App Store maker supports 1 to 10 slides in one project.",
      },
      {
        q: "Is the App Store screenshot generator free with no watermark?",
        a: "Yes. It is free, open source, runs in your browser without uploading unreleased builds, and adds no watermark.",
      },
      {
        q: "How do I make Google Play screenshots?",
        a: "Use the main editor at 9:16 (1080x1920) for portrait phone listings or 16:9 (1920x1080) for landscape games and tablets, or resize an existing set at /resize-image.",
      },
    ],
    related: [STORE, MOCKUPS, RESIZE],
  },
  {
    kind: "how-to",
    topic: "publish",
    slug: "how-to-take-and-edit-screenshot",
    title: "How to Take a Screenshot and Edit It (Mac, Windows, Chromebook)",
    metaDescription:
      "Every keyboard shortcut to capture a screenshot to your clipboard on Mac, Windows, and Chromebook, plus how to paste it straight into a free browser editor to annotate, blur, or style.",
    keywords: [
      "how to take a screenshot and edit it",
      "screenshot and edit",
      "screenshot shortcut mac",
      "screenshot shortcut windows",
      "chromebook screenshot",
      "edit screenshot",
    ],
    answer:
      "Capture directly to your clipboard (Shift+Cmd+Ctrl+4 on Mac, Windows+Shift+S on Windows, Ctrl+Shift+Show Windows on Chromebook), then open www.screenshot-studio.com/editor and press Cmd+V or Ctrl+V. Your capture opens immediately ready to annotate, blur sensitive text, frame, and export without cluttering your desktop with raw files.",
    cta: EDITOR_CTA,
    steps: [
      {
        title: "Capture to the clipboard",
        body: "Use your OS clipboard shortcut so no temporary PNG lands on your desktop: Shift+Cmd+Ctrl+4 on Mac, Windows+Shift+S on Windows, or Ctrl+Shift+Show Windows on Chromebook.",
      },
      {
        title: "Open the editor",
        body: "Go to www.screenshot-studio.com/editor in any browser. Bookmark it so the next edit is one click away.",
      },
      {
        title: "Paste directly onto the canvas",
        body: "Press Cmd+V on Mac or Ctrl+V on Windows and ChromeOS. Pasting anywhere on Screenshot Studio opens the image directly in the editor.",
      },
      {
        title: "Annotate, redact, or style",
        body: "Add arrows, text, and blur in the Design tab, click Beautify for an instant matching background, or switch to a Browser or Device frame.",
      },
      EXPORT_STEP,
    ],
    sections: [
      {
        heading: "Screenshot keyboard shortcuts by operating system",
        paragraphs: [
          "Clipboard shortcuts are the fastest workflow because you skip saving, locating, and deleting intermediate screenshot files.",
        ],
        table: {
          headers: ["OS", "Area to clipboard", "Area to file", "Full screen / toolbar"],
          rows: [
            ["macOS", "Shift + Cmd + Ctrl + 4", "Shift + Cmd + 4", "Shift + Cmd + 5 (toolbar) / Shift + Cmd + 3 (full)"],
            ["Windows 10 / 11", "Windows + Shift + S", "Windows + Print Screen (Pictures > Screenshots)", "Alt + Print Screen (active window to clipboard)"],
            ["ChromeOS", "Ctrl + Shift + Show Windows (also saves)", "Ctrl + Shift + Show Windows", "Ctrl + Show Windows (full screen)"],
          ],
        },
      },
      {
        heading: "Window capture tip on macOS",
        paragraphs: [
          "Press Shift + Cmd + Ctrl + 4, then press Space to turn the crosshair into a camera icon and click any open window. Hold Option while clicking to omit macOS's default grey window drop shadow so you can add a clean custom shadow and background in the editor.",
        ],
      },
    ],
    faqs: [
      {
        q: "How do I screenshot and edit right away without saving a file?",
        a: "Capture to the clipboard with Shift+Cmd+Ctrl+4 (Mac) or Windows+Shift+S (Windows), then paste into www.screenshot-studio.com/editor with Cmd+V or Ctrl+V.",
      },
      {
        q: "Can I paste a screenshot on any page of Screenshot Studio?",
        a: "Yes. Pasting or dropping an image anywhere on Screenshot Studio opens it in the editor. If the editor already has an image, the new one is added as an overlay layer.",
      },
      {
        q: "How do I crop or blur a screenshot quickly?",
        a: "Use /crop-image for freehand or aspect-ratio cropping and /blur-image for Gaussian, Mosaic, Frost, or Solid redaction—both run locally in your browser with no upload.",
      },
      PRIVACY_FAQ,
    ],
    related: [FREE_EDITOR, BLUR, CROP, COMPRESS],
  },
  {
    kind: "how-to",
    topic: "publish",
    slug: "how-to-screenshot-a-tweet",
    title: "How to Screenshot a Tweet (X Post) Cleanly for Free",
    metaDescription:
      "Turn any X (Twitter) post into a sharp, clutter-free image: paste the post link, choose a light or dark card, add a gradient background, and download a clean PNG. Free, no X login.",
    keywords: [
      "tweet screenshot",
      "screenshot a tweet",
      "tweet to image",
      "x post screenshot",
      "x post to image converter free",
      "twitter screenshot generator",
    ],
    answer:
      "Instead of cropping a cluttered screenshot of your X feed, paste the post's URL into Screenshot Studio's Tweet to image tool (/tweet). It renders a crisp light or dark card with zero surrounding feed noise, lets you add a background and padding, and downloads a high-resolution PNG with no X login and no watermark.",
    cta: { href: "/tweet", label: "Open Tweet to image" },
    steps: [
      {
        title: "Copy the X post link",
        body: "On X (Twitter), open the post's share menu and choose Copy link, or copy the URL directly from your browser's address bar.",
      },
      {
        title: "Paste it into Tweet to image",
        body: "Go to www.screenshot-studio.com/tweet and paste the link. The post renders immediately as a clean card without sidebars, replies, or browser chrome.",
      },
      {
        title: "Style the card and background",
        body: "Choose a light or dark card theme, pick a gradient or solid background, toggle metrics if needed, and adjust the padding.",
      },
      {
        title: "Download or share",
        body: "Export a sharp PNG ready for LinkedIn, Instagram, newsletters, slides, or landing-page testimonials.",
      },
    ],
    sections: [
      {
        heading: "Why render a tweet card instead of taking a screen capture?",
        paragraphs: [
          "A raw OS screenshot of X picks up surrounding feed noise, low-DPI text scaling, browser scrollbars, and your own logged-in profile icons. Rendering the post into a dedicated card produces a consistent, Retina-sharp image every time.",
        ],
        table: {
          headers: ["Use case", "Recommended card look", "Why it works"],
          rows: [
            ["Landing page testimonials", "Match site light/dark theme + subtle background", "Looks native and loads faster than embedded X scripts"],
            ["LinkedIn & Instagram reposts", "High-contrast gradient background + generous padding", "Native image posts get wider reach than bare X links"],
            ["Newsletters & slide decks", "Clean light card + tight padding", "Readable on phones and projectors without zooming"],
          ],
        },
      },
    ],
    faqs: [
      {
        q: "Do I need to log in to X or create an account?",
        a: "No. Paste a link to any public X post and the tool builds the image without an X login or Screenshot Studio account.",
      },
      {
        q: "Can I make a dark mode tweet image?",
        a: "Yes. Toggle the card theme between light and dark before downloading.",
      },
      {
        q: "Does it work with private or protected X accounts?",
        a: "No. Only public posts can be fetched and rendered as images.",
      },
      NO_WATERMARK_FAQ,
    ],
    related: [TWEET, SOCIAL, BEAUTIFIER],
  },
];

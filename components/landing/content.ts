// All copy and demo data for the Media Plug landing page.

export const brand = {
  name: "Media Plug",
  tagline: "Verified social accounts, ready to launch.",
  cta: "Browse accounts",
};

/** Shown by every call-to-action until wired to a live checkout or catalog flow. */
export const ctaToast = {
  title: `${brand.name} storefront`,
  description: "Connect this button to your account catalog or escrow checkout.",
};

export const links = [
  { href: "shop", label: "Shop" },
  { href: "#mp-categories", label: "Categories" },
  { href: "#mp-featured", label: "Featured" },
  { href: "#mp-offer", label: "Why Media Plug" },
  { href: "#mp-process", label: "How It Works" },
  { href: "#mp-faq", label: "FAQ" },
];

export type Column = "featured" | "metrics" | "delivery";

export const columns: { id: Column; title: string; color: string; empty: string }[] = [
  {
    id: "featured",
    title: "Listings",
    color: "var(--vesper-primary)",
    empty: "Select a platform to preview verified listings.",
  },
  {
    id: "metrics",
    title: "Audit & Metrics",
    color: "var(--vesper-rose)",
    empty: "Engagement and audience checks appear here.",
  },
  {
    id: "delivery",
    title: "Escrow & Handoff",
    color: "var(--vesper-gold)",
    empty: "Transfer terms load for each platform.",
  },
];

export const platforms: {
  name: string;
  tier: string;
  tag: string;
  color: string;
  lines: { col: Column; text: string; src: string }[];
}[] = [
  {
    name: "Instagram",
    tier: "42k–180k",
    tag: "Aged & Creator",
    color: "var(--vesper-primary)",
    lines: [
      { col: "featured", text: "@fitdaily.co · 84k followers · $690", src: "Fitness niche" },
      { col: "metrics", text: "4.8% avg engagement · 78% US & UK audience", src: "Live audit" },
    ],
  },
  {
    name: "TikTok",
    tier: "100k+",
    tag: "Shop & Rewards",
    color: "var(--vesper-rose)",
    lines: [
      { col: "featured", text: "@viralclips.hq · 140k followers · $820", src: "Creator Rewards" },
      { col: "delivery", text: "OG email + 2FA swap in under 15 minutes", src: "Escrow vault" },
    ],
  },
  {
    name: "YouTube",
    tier: "25k–120k",
    tag: "Monetized",
    color: "var(--vesper-violet)",
    lines: [
      { col: "featured", text: "TechBrief Daily · 48k subscribers · $1,250", src: "AdSense ready" },
      { col: "metrics", text: "0 copyright strikes · $1.2k/mo avg RPM", src: "Studio check" },
    ],
  },
  {
    name: "X / Twitter",
    tier: "15k–90k",
    tag: "OG & Blue",
    color: "var(--vesper-teal)",
    lines: [
      { col: "metrics", text: "2016 creation year · clean handle history", src: "Account age" },
      { col: "delivery", text: "48-hour replacement guarantee included", src: "Buyer protection" },
    ],
  },
];

export type SocialKey =
  | "instagram"
  | "tiktok"
  | "youtube"
  | "x"
  | "facebook"
  | "snapchat"
  | "telegram"
  | "threads";

export const slips = [
  {
    color: "var(--vesper-primary)",
    title: "Instagram & Threads",
    text: "Aged creator, niche theme, and e-commerce ready pages with original email and clean audience audits.",
    rows: [
      ["Creator · 84k · Fitness", "$690"],
      ["Lifestyle · 120k · US Geo", "$940"],
      ["Threads Ready · 42k", "$380"],
    ],
  },
  {
    color: "var(--vesper-rose)",
    title: "TikTok & YouTube",
    text: "Monetized channels and Creator Rewards accounts with verified RPM history and zero policy strikes.",
    rows: [
      ["TikTok Shop · 140k", "$820"],
      ["YouTube AdSense · 48k", "$1,250"],
      ["Shorts Channel · 95k", "$760"],
    ],
  },
  {
    color: "var(--vesper-gold)",
    title: "X & Community",
    text: "Established X handles, Telegram channels, and community hubs built for Web3, SaaS, and media brands.",
    rows: [
      ["X Aged (2016) · 32k", "$410"],
      ["Telegram Channel · 65k", "$540"],
      ["Facebook Page · 110k", "$490"],
    ],
  },
];

export const featuredAccounts: {
  platform: SocialKey;
  platformLabel: string;
  handle: string;
  niche: string;
  audience: string;
  engagement: string;
  age: string;
  price: string;
  paymentUrl: string;
}[] = [
  {
    platform: "instagram",
    platformLabel: "Instagram",
    handle: "@fitdaily.co",
    niche: "Fitness & Wellness",
    audience: "84.2k followers",
    engagement: "4.8% ER · 78% US/UK",
    age: "Est. 2018 · OGE",
    price: "$690",
    paymentUrl: "https://pay.mediaplug.store/checkout/fitdaily-co",
  },
  {
    platform: "tiktok",
    platformLabel: "TikTok",
    handle: "@viralclips.hq",
    niche: "Entertainment & Edits",
    audience: "140.5k followers",
    engagement: "Creator Rewards ON",
    age: "Est. 2020 · OGE",
    price: "$820",
    paymentUrl: "https://pay.mediaplug.store/checkout/viralclips-hq",
  },
  {
    platform: "youtube",
    platformLabel: "YouTube",
    handle: "TechBrief Daily",
    niche: "Tech & SaaS Reviews",
    audience: "48.0k subscribers",
    engagement: "$1.2k/mo avg RPM",
    age: "Monetized · 0 Strikes",
    price: "$1,250",
    paymentUrl: "https://pay.mediaplug.store/checkout/techbrief-daily",
  },
  {
    platform: "x",
    platformLabel: "X / Twitter",
    handle: "@alphathreads",
    niche: "Finance & Startups",
    audience: "32.4k followers",
    engagement: "3.9% ER · High Reach",
    age: "Est. 2016 · Verified",
    price: "$410",
    paymentUrl: "https://pay.mediaplug.store/checkout/alphathreads",
  },
];

export const shopCategories: {
  id: SocialKey;
  name: string;
  count: string;
  accent: string;
}[] = [
  { id: "instagram", name: "Instagram", count: "140+ accounts", accent: "#E1306C" },
  { id: "tiktok", name: "TikTok", count: "95+ accounts", accent: "#25F4EE" },
  { id: "youtube", name: "YouTube", count: "60+ channels", accent: "#FF0000" },
  { id: "x", name: "X (Twitter)", count: "85+ handles", accent: "#f4ede6" },
  { id: "facebook", name: "Facebook", count: "50+ pages", accent: "#1877F2" },
  { id: "snapchat", name: "Snapchat", count: "30+ profiles", accent: "#FFFC00" },
  { id: "telegram", name: "Telegram", count: "45+ channels", accent: "#26A5E4" },
  { id: "threads", name: "Threads", count: "40+ accounts", accent: "#f4ede6" },
];

export const whatWeOffer = [
  {
    id: "verified",
    title: "Verified Account Sales",
    description:
      "Every account is manually audited for authentic follower history, audience geography, clean policy standing, and original email (OGE) ownership.",
    highlights: ["Organic audience audit", "Original email included", "48-hour replacement warranty"],
  },
  {
    id: "tracking",
    title: "Real-Time Order Tracking",
    description:
      "Follow every step from checkout to credential handoff in real time—with live status updates and direct access to an on-site support agent.",
    highlights: ["Live transfer milestones", "Instant credential vault", "24/7 on-site agent chat"],
  },
  {
    id: "wallet",
    title: "Secure Wallet Payments",
    description:
      "Fund your Media Plug wallet once for instant one-click purchases, or check out directly via our hosted payment URL without funding an account.",
    highlights: ["In-wallet balance checkout", "Direct payment URL option", "Escrow-protected release"],
  },
];

export const processSteps = [
  {
    time: "01",
    title: "Create a free account",
    text: "Sign up in seconds to unlock verified account metrics, saved wishlists, and your personal order dashboard.",
  },
  {
    time: "02",
    title: "Fund account — or pay directly",
    text: "Top up your Media Plug wallet for instant one-click checkout, or pay directly via a secure payment URL without funding your account first.",
  },
  {
    time: "03",
    title: "Pick a service",
    text: "Choose your verified social media account by platform, niche, audience country, and follower tier.",
  },
  {
    time: "04",
    title: "Track your order",
    text: "Watch credential delivery and recovery transfer happen in real time—or chat directly with a live agent on the site if you need help.",
  },
];

export const paymentModes = [
  {
    badge: "Recommended",
    title: "In-Wallet Balance",
    description:
      "Fund your Media Plug account once using card or crypto and purchase multiple accounts instantly with zero checkout friction.",
    cta: "Fund wallet",
  },
  {
    badge: "No funding required",
    title: "Direct Payment URL",
    description:
      "Prefer to buy without funding your wallet? Open a direct payment link at checkout and complete your order in a single step.",
    cta: "Open direct payment URL",
    url: "https://pay.mediaplug.store/direct-checkout",
  },
];

export const recentlyAdded: {
  platform: SocialKey;
  platformLabel: string;
  handle: string;
  niche: string;
  followers: string;
  added: string;
  price: string;
}[] = [
  {
    platform: "instagram",
    platformLabel: "Instagram",
    handle: "@minimal.spaces",
    niche: "Interior Design",
    followers: "62.8k",
    added: "18 mins ago",
    price: "$540",
  },
  {
    platform: "tiktok",
    platformLabel: "TikTok",
    handle: "@quickrecipes.io",
    niche: "Food & Cooking",
    followers: "118k",
    added: "1 hr ago",
    price: "$740",
  },
  {
    platform: "youtube",
    platformLabel: "YouTube",
    handle: "Lofi Focus Lab",
    niche: "Music & Study",
    followers: "34.5k",
    added: "2 hrs ago",
    price: "$980",
  },
  {
    platform: "telegram",
    platformLabel: "Telegram",
    handle: "t.me/saasdeals_hq",
    niche: "Tech & Deals",
    followers: "41.2k",
    added: "3 hrs ago",
    price: "$460",
  },
];

export const stats = [
  { value: 12, suffix: " min", label: "average escrow handoff" },
  { value: 99, suffix: "%", label: "clean transfer success rate" },
  { value: 48, suffix: " hr", label: "account replacement warranty" },
];

export const faq = [
  {
    q: "Are the followers and engagement real?",
    a: "Yes. Every Media Plug listing is audited for organic growth, audience geography, and real engagement before it goes live on the marketplace.",
  },
  {
    q: "Do I have to fund my wallet to buy an account?",
    a: "No. You can fund your in-app wallet for instant one-click purchases, or use our Direct Payment URL option to pay directly for a single order without funding your account.",
  },
  {
    q: "How do I track my order after paying?",
    a: "Every purchase includes real-time order tracking from payment confirmation to credential delivery, 2FA reset, and final ownership sign-off.",
  },
  {
    q: "What if I run into an issue during transfer?",
    a: "You can chat directly with a live Media Plug support agent right on the site at any time, and every order is backed by our 48-hour replacement guarantee.",
  },
  {
    q: "Do I receive the original email (OGE)?",
    a: "Yes. All creator and aged accounts include the original registration email or full verified recovery transfer so you have permanent control.",
  },
];

export const marks = ["Kestrel", "Northline", "PulseDrop", "VerveLabs", "MonoMedia"];

export const footerNote = "Verified social media accounts with escrow protection, real-time tracking, and live agent support.";

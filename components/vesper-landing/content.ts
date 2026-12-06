// All copy and demo data for the landing lives here, so the page can be re-written
// without touching the layout. Everything below is placeholder text from the Vesper concept.

export const brand = {
  name: "Vesper",
  tagline: "The day, wrapped up before you leave.",
  cta: "Start tonight",
};

/** Shown by every call-to-action until you wire them to something real. */
export const ctaToast = {
  title: `${brand.name} is a placeholder`,
  description: "Connect this button to your sign-up or contact flow.",
};

export const links = [
  { href: "#vesper-page", label: "The page" },
  { href: "#vesper-evening", label: "The evening" },
  { href: "#vesper-pricing", label: "Pricing" },
  { href: "#vesper-faq", label: "Questions" },
];

export type Column = "shipped" | "stuck" | "tomorrow";

export const columns: { id: Column; title: string; color: string; empty: string }[] = [
  { id: "shipped", title: "Shipped", color: "var(--vesper-primary)", empty: "Nothing yet. People are still working." },
  { id: "stuck", title: "Stuck", color: "var(--vesper-rose)", empty: "Nobody is blocked so far." },
  { id: "tomorrow", title: "Tomorrow", color: "var(--vesper-gold)", empty: "Fills in as calendars settle." },
];

export const team: {
  name: string;
  role: string;
  at: string;
  color: string;
  lines: { col: Column; text: string; src: string }[];
}[] = [
  {
    name: "Maya",
    role: "Design",
    at: "17:38",
    color: "var(--vesper-rose)",
    lines: [{ col: "shipped", text: "New onboarding screens are live for everyone", src: "Design file" }],
  },
  {
    name: "Idris",
    role: "Backend",
    at: "17:44",
    color: "var(--vesper-violet)",
    lines: [
      { col: "shipped", text: "Rate limits merged for the public API", src: "Repository" },
      { col: "stuck", text: "Data export wording is waiting on legal", src: "Tracker · 3 days" },
    ],
  },
  {
    name: "Chen",
    role: "Mobile",
    at: "17:51",
    color: "var(--vesper-clay)",
    lines: [{ col: "shipped", text: "Version 4.2.1 is out to beta testers", src: "Release notes" }],
  },
  {
    name: "Ana",
    role: "Support",
    at: "17:57",
    color: "var(--vesper-teal)",
    lines: [
      { col: "tomorrow", text: "9:30 call with Northwind about single sign-on", src: "Calendar" },
      { col: "tomorrow", text: "Refund policy draft is due Friday", src: "Tracker" },
    ],
  },
];

export const slips = [
  {
    color: "var(--vesper-primary)",
    title: "Shipped",
    text: "Merged work, released versions and closed tickets, written as plain sentences a manager can read on a phone.",
    rows: [
      ["Checkout redesign is live", "Repository"],
      ["14 support tickets closed", "Helpdesk"],
      ["Q3 pricing page approved", "Docs"],
    ],
  },
  {
    color: "var(--vesper-rose)",
    title: "Stuck",
    text: "Anything that has not moved in two days, with the person it waits on. One tap sends them a polite nudge.",
    rows: [
      ["Vendor contract, with legal", "5 days"],
      ["iOS review, with Apple", "2 days"],
      ["Brand photos, with the agency", "2 days"],
    ],
  },
  {
    color: "var(--vesper-gold)",
    title: "Tomorrow",
    text: "First meeting, due dates and who is away, so the morning starts with a plan and not with a search.",
    rows: [
      ["9:30 customer call", "Calendar"],
      ["Roadmap review due", "Tracker"],
      ["Idris is off until Monday", "Time off"],
    ],
  },
];

export const evening = [
  { time: "17:00", title: "Vesper starts reading", text: "It looks at today in the tools you connected. Nobody fills in a form and nothing is tracked by the minute." },
  { time: "17:40", title: "One question, only if needed", text: "When a status is unclear, the owner gets a single message: done, moving or stuck? One tap answers it." },
  { time: "18:00", title: "The page goes out", text: "One short page lands in the channel and in the inbox. It takes about four minutes to read." },
  { time: "08:30", title: "A two-line morning note", text: "What changed overnight and the first thing on the calendar. Then Vesper stays quiet until evening." },
];

export const stats = [
  { value: 4, suffix: " min", label: "to read the whole day" },
  { value: 92, suffix: "%", label: "open it before they leave" },
  { value: 0, suffix: "", label: "status meetings on the calendar" },
];

export const plans = [
  {
    name: "Small team",
    price: "$0",
    note: "up to 10 people, for good",
    features: ["One digest every evening", "Three connected tools", "30 days of history"],
    cta: "Start with tonight",
    featured: false,
  },
  {
    name: "Company",
    price: "$4",
    note: "per person, per month",
    features: ["A digest per team and one for the company", "Unlimited tools and history", "Nudges, morning notes and exports"],
    cta: "Start a 30-day trial",
    featured: true,
  },
];

export const faq = [
  { q: "Does Vesper track how long people work?", a: "No. It reads what changed in your tools, never screens, keystrokes or hours. A sign-off is only a signal that someone is done for the day." },
  { q: "What if someone forgets to sign off?", a: "The page still goes out at six with what Vesper found. Their part is marked as still open and updates if they sign off later." },
  { q: "Which tools can it read?", a: "In this concept: your code host, your tracker, your helpdesk, your calendar and your documents. Each one is read-only." },
  { q: "Can we change the time?", a: "Yes. Each team picks its own hour and time zone, and remote teams can get one page per region." },
  { q: "Is any of this real?", a: "The page you are reading is a design concept. The demo above runs in your browser with invented people and work." },
];

export const marks = ["Halden", "Pearlwork", "Quillbay", "Tamarin", "Northfold"];

export const footerNote = "The team, the work and the prices are invented for this demo.";

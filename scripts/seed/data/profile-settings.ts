/** Singleton seed documents: Profile and SiteSettings (with honest placeholders). */

const SEED_DATE = new Date("2026-01-01T00:00:00.000Z");

export const SEED_PROFILE: Record<string, unknown> = {
  key: "main",
  fullName: "Aditya Bapusaheb Chaudhari",
  headline: "Full-Stack Software Developer",
  role: "Junior Software Developer",
  company: {
    name: "Akarvi Labs Pvt. Ltd.",
    url: "https://akarvi.com",
  },
  shortBio:
    "Full-stack software developer currently working as a Junior Software Developer at Akarvi Labs, focused on building practical web and mobile experiences with modern JavaScript and Java tooling.",
  publicEmail: null,
  location: null,
  avatarUrl: null,
  resume: {
    url: null,
    label: "Download résumé",
    updatedAt: null,
  },
  story: [
    "## My Story",
    "",
    "I am Aditya Bapusaheb Chaudhari, a full-stack software developer and currently a Junior Software Developer at Akarvi Labs. My work centres on learning by building: taking an idea from a rough sketch to a working product, and documenting what changes along the way.",
    "",
    "This website is both a portfolio and a working lab. It collects the projects I build, the topics I am studying, and the experiments I run while exploring interface engineering, backend systems, and AI-assisted development.",
    "",
    "This seed copy is sample placeholder content for owner review. Personal background, interests, and project details will be replaced with verified details before launch.",
  ].join("\n"),
  journeyIntro: "A timeline of the work, study, and experiments that shape how I build software.",
  pullQuote: "Learn deliberately, build openly, and keep the feedback loop short.",
  beliefs: [
    "Clear fundamentals matter more than a long list of frameworks.",
    "Good software is shaped by understanding the problem before choosing the tool.",
    "Readable code and honest documentation save future teams time.",
    "Shipping small, testable increments makes feedback faster and decisions calmer.",
  ],
  philosophy: [
    {
      title: "Learn in public",
      body: "Share notes and progress while learning so others can follow the reasoning and I can catch gaps early.",
    },
    {
      title: "Prefer simple systems",
      body: "Start with the simplest design that meets the requirement, then add complexity only when evidence asks for it.",
    },
    {
      title: "Accessibility is part of quality",
      body: "Keyboard support, contrast, and clear semantics belong in the first pass rather than the final polish.",
    },
    {
      title: "Measure before optimizing",
      body: "Profile the real bottleneck and verify the improvement instead of guessing at what will be faster.",
    },
  ],
  goals: [
    "Grow into a dependable full-stack engineer across web and mobile.",
    "Build and document reusable products that solve real problems.",
    "Contribute consistently to open-source and collaborative learning projects.",
  ],
  interests: [],
  needsReview: true,
};

export const SEED_SITE_SETTINGS: Record<string, unknown> = {
  key: "main",
  siteName: "ADITYA.DEV",
  tagline: "Building ideas into digital experiences.",
  defaultSeo: {
    title: "Aditya Chaudhari — Full-Stack Software Developer",
    description:
      "Portfolio, learning hub, and lab of Aditya Chaudhari, a full-stack software developer building practical web and mobile experiences.",
    ogImageUrl: "/images/og/placeholder-og.webp",
  },
  availability: {
    status: "open",
    label: "Open to collaboration",
    note: "Sample status — confirm availability before launch.",
    acceptingCollaborations: true,
    updatedAt: SEED_DATE,
  },
  hero: {
    statusLine: "Junior Software Developer · Akarvi Labs",
    headingLines: ["Building ideas into", "*digital*", "experiences."],
    intro:
      "I'm Aditya, a full-stack software developer. This space collects the projects I build, the things I'm learning, and the experiments I run along the way.",
    primaryCta: { label: "Explore Projects", href: "/projects" },
    secondaryCta: { label: "Read My Story", href: "/about" },
  },
  liveStatus: {
    workStatus: "Junior Software Developer at Akarvi Labs",
    currentFocus: "Building full-stack products and sharing the learning process in public.",
    exploring: ["System Design", "Cloud Infrastructure", "AI-assisted development"],
    latestProjectId: null,
    updatedAt: SEED_DATE,
  },
  stats: [
    {
      key: "years-experience",
      label: "Years experience",
      value: null,
      suffix: "+",
      note: "Placeholder — add a verified number",
      isPlaceholder: true,
      visible: true,
      order: 0,
    },
    {
      key: "projects-built",
      label: "Projects built",
      value: null,
      note: "Placeholder — add a verified number",
      isPlaceholder: true,
      visible: true,
      order: 1,
    },
    {
      key: "technologies",
      label: "Technologies used",
      value: null,
      note: "Placeholder — add a verified number",
      isPlaceholder: true,
      visible: true,
      order: 2,
    },
    {
      key: "articles-written",
      label: "Articles written",
      value: null,
      note: "Placeholder — add a verified number",
      isPlaceholder: true,
      visible: true,
      order: 3,
    },
  ],
  focusAreas: [
    {
      title: "System Design",
      description: "Learning to break problems into reliable components and clear trade-offs.",
      iconKey: "workflow",
      note: "Sample focus area",
      visible: true,
      order: 0,
    },
    {
      title: "Cloud Infrastructure",
      description:
        "Exploring deployment, containers, and the operational side of shipped software.",
      iconKey: "cloud",
      note: "Sample focus area",
      visible: true,
      order: 1,
    },
    {
      title: "AI-powered development",
      description: "Using AI tools thoughtfully to speed up learning, prototyping, and review.",
      iconKey: "brain",
      note: "Sample focus area",
      visible: true,
      order: 2,
    },
    {
      title: "Full-stack architecture",
      description: "Connecting interface, API, and data layers into coherent products.",
      iconKey: "layers",
      note: "Sample focus area",
      visible: true,
      order: 3,
    },
    {
      title: "React Native",
      description: "Building cross-platform mobile flows with a shared TypeScript foundation.",
      iconKey: "smartphone",
      note: "Sample focus area",
      visible: true,
      order: 4,
    },
  ],
  collaborationCta: {
    heading: "Have an idea? Let's build something meaningful.",
    body: "Share what you want to build and how you'd like to collaborate. I reply to thoughtful requests as time allows.",
    primaryLabel: "Start a collaboration",
    secondaryLabel: "Read opportunities",
  },
  contactIntro:
    "Have a question or want to work together? Use the form to send a message and I'll get back to you when I can.",
  footerNote: "Built with Next.js and MongoDB. Sample content is marked for review.",
  notificationEmail: null,
};

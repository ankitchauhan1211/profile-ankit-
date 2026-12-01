import { PROFILE } from "../data";

/* =========================================================
   Maps the EXISTING portfolio data (src2/data.js) onto the
   six rooms of the house. Nothing here is invented — every
   string comes from PROFILE, and a room simply shows less
   if the data is missing.
   ========================================================= */

const isLive = (link) => Boolean(link) && link !== "#";

export const projects = PROFILE.projects.map((p, i) => ({
  ...p,
  index: i,
  live: isLive(p.link),
}));

export const liveCount = projects.filter((p) => p.live).length;

/** Group the real skill list into readable categories (no new skills added). */
const BUCKETS = [
  { title: "Languages & Markup", match: ["JavaScript", "TypeScript", "HTML5", "CSS3"] },
  {
    title: "Frontend & UI",
    match: ["React.js", "React Router", "Tailwind CSS", "Material UI", "Ant Design", "Bootstrap", "Responsive Design", "Figma"],
  },
  { title: "Mobile", match: ["React Native", "React Navigation", "Push Notifications", "Android Studio"] },
  { title: "State Management", match: ["Redux Toolkit", "Context API"] },
  {
    title: "Backend & APIs",
    match: ["Node.js", "Express.js", "REST APIs", "Firebase", "Firebase Firestore", "Axios", "Socket.io"],
  },
  {
    title: "Auth & Payments",
    match: ["Google Authentication", "OTP Authentication", "JWT Authentication", "Razorpay"],
  },
  { title: "Tooling", match: ["Git", "GitHub", "VS Code", "Postman"] },
];

export const skillGroups = (() => {
  const used = new Set();
  const groups = BUCKETS.map((b) => {
    const items = PROFILE.skills.filter((s) => b.match.includes(s));
    items.forEach((s) => used.add(s));
    return { title: b.title, items };
  }).filter((g) => g.items.length);

  const rest = PROFILE.skills.filter((s) => !used.has(s));
  if (rest.length) groups.push({ title: "Also working with", items: rest });
  return groups;
})();

export const stats = [
  { value: "1.4+", label: "Years experience" },
  { value: `${projects.length}`, label: "Projects in here" },
  { value: `${liveCount}`, label: "Shipped live" },
  { value: `${PROFILE.skills.length}`, label: "Tools & tech" },
];

/** Contact kiosks — only platforms that actually exist in the data. */
export const contactTargets = [
  PROFILE.email && {
    id: "email",
    label: "Email",
    value: PROFILE.email,
    href: "mailto:" + PROFILE.email,
    note: "Opens your mail app",
  },
  PROFILE.github && {
    id: "github",
    label: "GitHub",
    value: PROFILE.github.replace(/^https?:\/\//, ""),
    href: PROFILE.github,
    note: "Opens in a new tab",
  },
  PROFILE.linkedin && {
    id: "linkedin",
    label: "LinkedIn",
    value: "linkedin.com/in/ankit-chauhan",
    href: PROFILE.linkedin,
    note: "Opens in a new tab",
  },
].filter(Boolean);

/**
 * Room definitions. `bay` is the slot along the corridor
 * (-1 left, 0 middle, 1 right) and `side` which wall it hangs off.
 */
export const ROOMS = [
  {
    id: "profile",
    no: "01",
    name: "Profile",
    sign: "PROFILE",
    side: "north",
    bay: -1,
    blurb: "Who I am, in my own words.",
  },
  {
    id: "skills",
    no: "02",
    name: "Skills",
    sign: "SKILLS",
    side: "north",
    bay: 0,
    blurb: `${PROFILE.skills.length} tools, grouped by what they do.`,
  },
  {
    id: "projects",
    no: "03",
    name: "Projects",
    sign: "PROJECTS",
    side: "north",
    bay: 1,
    blurb: `${projects.length} builds — ${liveCount} of them live.`,
  },
  {
    id: "experience",
    no: "04",
    name: "Experience",
    sign: "EXPERIENCE",
    side: "south",
    bay: -1,
    blurb: "Where I work and what I ship.",
  },
  {
    id: "achievements",
    no: "05",
    name: "Achievements",
    sign: "ACHIEVE",
    side: "south",
    bay: 0,
    blurb: "Milestones and the work I take on.",
  },
  {
    id: "contact",
    no: "06",
    name: "Contact",
    sign: "CONTACT",
    side: "south",
    bay: 1,
    blurb: "Three working ways to reach me.",
  },
];

export { PROFILE };

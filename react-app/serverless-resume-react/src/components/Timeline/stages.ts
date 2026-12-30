// The career arc on the homepage. The data lives here, apart from the JSX, so
// a test can read it and check the shape of the story.

export interface StageChip {
  label: string;
  // A chip that points somewhere: a path on this site or an external url.
  href?: string;
}

export interface Stage {
  // The stage of the software lifecycle this row covers
  name: string;
  years: string;
  // The company or the school the stage happened in
  where: string;
  // The line under the stage name. It is plain text with one optional link,
  // marked with a placeholder, so the copy stays readable in one place.
  body: string;
  // The link in the body text, for example the name of a project.
  link?: { label: string; href: string };
  chips: StageChip[];
  // The stage she is in now gets the accent card and the filled marker
  now?: boolean;
}

// Marks where the link goes in the body text.
export const LINK_MARK = "[link]";

// The career, newest first, read as a story: what she is building now, then
// the stage of the software lifecycle each earlier step belongs to.
export const stages: Stage[] = [
  {
    name: "Building agentic systems",
    years: "Now",
    where: "Own projects",
    body:
      "I built the same agent system twice, once with AWS Strands Agents and once with Google ADK, so I could compare the two on the same problem and write up what I found. I also ran an AI job-search agent inside Docker, where I found a git bug in the tool's own updater.",
    chips: [
      { label: "AWS Strands Agents" },
      { label: "Google ADK" },
      { label: "Docker" },
    ],
    now: true,
  },
  {
    name: "Running software in the cloud",
    years: "June 2025 to 2026",
    where: "SurveyMonkey",
    body:
      "I completed two cloud internships at SurveyMonkey and then joined full time from June 2025 to 2026, where my focus was across Terraform, Kubernetes, AWS and observability.",
    chips: [
      { label: "Terraform" },
      { label: "Kubernetes" },
      { label: "AWS" },
      { label: "Observability" },
    ],
  },
  {
    name: "Shipping software",
    years: "Internship",
    where: "Nokia",
    body:
      "After TD Bank I worked in DevOps and SRE at Nokia, where I learned how software gets shipped and how it keeps running once it is live.",
    chips: [{ label: "DevOps" }, { label: "SRE" }],
  },
  {
    name: "Testing software",
    years: "Internship",
    where: "TD Bank",
    body:
      "I started in quality engineering at TD Bank, where I tested software, and every job since then has taken me through another part of the software development lifecycle.",
    chips: [{ label: "Quality engineering" }],
  },
  {
    name: "Foundations",
    years: "2020-2025",
    where: "Carleton University",
    body:
      "I studied Computer Science Honours at Carleton, concentrating in Management and Business Systems with a minor in Business, and I made the Dean's Honour List. I started my [link] in 2022 and hold four of them now, and I taught an AWS course at The Key one summer.",
    link: {
      label: "AWS certifications",
      href: "https://www.credly.com/users/chigozirim-eke/badges",
    },
    chips: [
      { label: "4 AWS certifications" },
      { label: "Generative AI Developer - Professional" },
      { label: "Taught at The Key" },
    ],
  },
];

// The body text of a stage with the link placeholder taken out, so the copy
// can be read as one line.
export function stageText(stage: Stage): string {
  return stage.body.replace(LINK_MARK, stage.link?.label ?? "");
}

// Shared class lists, so every card, button and link of the same kind looks and behaves
// the same everywhere on the site. Change a style here, not in the component.

export const iconButtonClass =
  "inline-grid place-items-center w-9 h-9 border border-line rounded-full text-muted text-lg transition hover:text-accent hover:border-accent active:scale-[0.96]";

export const pillLinkClass =
  "inline-flex items-center gap-1.5 px-3 py-1 border border-line rounded-full text-sm font-medium whitespace-nowrap transition-colors hover:border-accent hover:text-accent";

export const sectionTitleClass = "font-display text-[1.375rem] font-semibold tracking-[-0.01em]";

export const pageTitleClass = "font-display text-[2rem] font-semibold leading-tight tracking-[-0.02em]";

export const cardClass =
  "flex flex-col gap-2 p-5 bg-card border border-line rounded-[14px] min-w-0";

export const cardHeadClass = "flex items-baseline justify-between gap-3";

export const cardTitleClass = "font-display text-lg font-semibold leading-[1.35] tracking-[-0.01em]";

export const cardMetaClass = "font-mono text-[0.8125rem] text-muted whitespace-nowrap tabular-nums";

export const cardDescClass = "text-muted text-[0.9375rem] leading-[1.6]";

export const cardLinksClass = "flex flex-wrap gap-4 mt-auto pt-1 text-[0.9375rem]";

// A small highlight for one piece of proof inside a sentence
export const proofChipClass =
  "inline-block rounded-full bg-accent-soft px-2 py-0.5 text-[0.8125rem] font-medium leading-5 text-accent";

// A small neutral chip for a tool, a platform or a credential
export const toolChipClass =
  "inline-block max-w-full rounded-full border border-line bg-surface px-2.5 py-0.5 text-[0.8125rem] font-medium leading-5 text-muted";

// The same chip in the accent colour, for the stage she is in now
export const chipAccentClass =
  "inline-block max-w-full rounded-full border border-accent bg-accent-soft px-2.5 py-0.5 text-[0.8125rem] font-medium leading-5 text-accent";

// A chip that opens a link. It keeps the neutral shape and only the text is in
// the accent colour, so a row of chips stays calm.
export const chipLinkClass =
  "inline-block max-w-full rounded-full border border-line bg-surface px-2.5 py-0.5 text-[0.8125rem] font-medium leading-5 text-accent transition-colors hover:border-accent hover:bg-accent-soft";

// The card for the stage she is in now. It repeats cardClass on purpose:
// cardClass sets the border colour, so the accent border has to come from
// its own class list instead of being added on top of it.
export const stageNowCardClass =
  "flex flex-col gap-2 p-5 bg-card border border-accent rounded-[14px] min-w-0";

// Header row of a stage card: the stage name on the left, the years on the
// right. The name wraps instead of pushing the years onto their own line.
export const stageHeadClass = "flex items-baseline justify-between gap-x-4 gap-y-1";

// The stage name inside that header, so it can shrink and wrap on a narrow screen
export const stageNameClass =
  "font-display text-lg font-semibold leading-[1.35] tracking-[-0.01em] min-w-0";

// Where a stage happened: the company or the school
export const stageWhereClass =
  "font-mono text-[0.75rem] uppercase tracking-[0.14em] text-muted";

// The line under the stage name, in the reading colour
export const stageBodyClass = "text-[0.9375rem] leading-[1.6] max-w-[54ch]";

// Blog cards: white titles and links that turn magenta on hover
export const blogLinkClass = "text-fg no-underline transition-colors hover:text-accent";

// Project cards: magenta titles that underline on hover. Project links use .text-link.
export const projectTitleLinkClass =
  "text-accent no-underline decoration-2 underline-offset-4 hover:underline";

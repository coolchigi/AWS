import React from "react";
import { Link } from "react-router-dom";
import { LINK_MARK, type Stage, type StageChip } from "./stages";
import {
  cardClass,
  cardMetaClass,
  chipAccentClass,
  chipLinkClass,
  stageBodyClass,
  stageHeadClass,
  stageNameClass,
  stageNowCardClass,
  stageWhereClass,
  toolChipClass,
} from "../ui";

// A chip is a link when it points somewhere, and plain text when it does not.
// The label always reads on its own, so nothing is carried by colour alone.
const Chip: React.FC<{ chip: StageChip; now?: boolean }> = ({ chip, now }) => {
  const className = now ? chipAccentClass : chip.href ? chipLinkClass : toolChipClass;

  if (!chip.href) {
    return <span className={className}>{chip.label}</span>;
  }

  if (chip.href.startsWith("/")) {
    return (
      <Link to={chip.href} className={className}>
        {chip.label}
      </Link>
    );
  }

  return (
    <a href={chip.href} target="_blank" rel="noopener noreferrer" className={className}>
      {chip.label}
    </a>
  );
};

// The line under the stage name. The link, when there is one, sits where the
// placeholder is in the copy.
const StageBody: React.FC<{ stage: Stage }> = ({ stage }) => {
  const [before, after] = stage.body.split(LINK_MARK);

  const link = stage.link;
  const linkNode = !link ? null : link.href.startsWith("/") ? (
    <Link to={link.href} className="text-link">
      {link.label}
    </Link>
  ) : (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className="text-link">
      {link.label}
    </a>
  );

  return (
    <p className={stageBodyClass}>
      {before}
      {linkNode}
      {after}
    </p>
  );
};

interface StageCardProps {
  stage: Stage;
}

// One stage of the career arc: the stage name, the years, where it happened,
// one line on what she did and a few chips of proof.
const StageCard: React.FC<StageCardProps> = ({ stage }) => (
  <div className={stage.now ? stageNowCardClass : cardClass}>
    <div className={stageHeadClass}>
      <h3 className={stageNameClass}>{stage.name}</h3>
      <span className={cardMetaClass}>{stage.years}</span>
    </div>
    <p className={stageWhereClass}>{stage.where}</p>
    <StageBody stage={stage} />
    {stage.chips.length > 0 && (
      <ul className="flex flex-wrap gap-2 mt-1">
        {stage.chips.map((chip) => (
          <li key={chip.label}>
            <Chip chip={chip} now={stage.now} />
          </li>
        ))}
      </ul>
    )}
  </div>
);

export default StageCard;

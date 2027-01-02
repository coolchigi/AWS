import React from "react";
import SectionHead from "../SectionHead/SectionHead";
import StageCard from "./StageCard";
import { stages } from "./stages";

const Timeline: React.FC = () => (
  <section id="timeline" aria-labelledby="timeline-title">
    <SectionHead id="timeline-title" title="A brief timeline" />
    <p className="text-muted text-[1.0625rem] max-w-[56ch] -mt-2 mb-7">
      Here is how my career has gone so far, from where I am now back to where I started.
    </p>

    {/* The stages of the career arc, newest first. The rail and the markers are
        drawn in CSS, so the list still reads as a list to a screen reader. */}
    <ol className="timeline-arc grid gap-5">
      {stages.map((stage) => (
        <li key={stage.name} className="timeline-stage relative">
          {stage.now ? (
            <span aria-hidden="true" className="timeline-marker timeline-marker-now">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            </span>
          ) : (
            <span aria-hidden="true" className="timeline-marker" />
          )}
          <StageCard stage={stage} />
        </li>
      ))}
    </ol>
  </section>
);

export default Timeline;

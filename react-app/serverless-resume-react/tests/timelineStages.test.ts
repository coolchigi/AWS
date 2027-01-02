// Checks the shape of the career arc on the homepage: the stages run newest
// first, one stage is the current one, and every stage carries the parts a
// card needs. Run with `npm test`.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Stage } from "../src/components/Timeline/stages.ts";

const { LINK_MARK, stages, stageText } = await import(
  "../src/components/Timeline/stages.ts"
);

// Finds a stage that matches, and stops the test when there is none, so the
// checks below can use it without guarding every line.
function findStage(
  matches: (stage: Stage) => boolean,
  message: string
): Stage {
  const found = stages.find(matches);
  if (!found) throw new Error(message);
  return found;
}

describe("the career arc", () => {
  it("marks exactly one stage as the current one, and it is the first", () => {
    const now = stages.filter((stage) => stage.now);

    assert.equal(now.length, 1);
    assert.equal(now[0], stages[0]);
  });

  it("gives every stage years, a place, copy and at least one chip", () => {
    stages.forEach((stage) => {
      assert.ok(stage.years.length > 0, stage.name + " has no years");
      assert.ok(stage.where.length > 0, stage.name + " has no place");
      assert.ok(stageText(stage).length > 0, stage.name + " has no copy");
      assert.ok(stage.chips.length > 0, stage.name + " has no chips");
      stage.chips.forEach((chip) => {
        assert.ok(chip.label.length > 0, "a chip of " + stage.name + " has no label");
      });
    });
  });

  it("gives every stage a name of its own", () => {
    const names = stages.map((stage) => stage.name);

    assert.equal(new Set(names).size, names.length);
    names.forEach((name) => assert.ok(name.length > 0));
  });

  it("gives every stage chips that can be told apart", () => {
    stages.forEach((stage) => {
      const labels = stage.chips.map((chip) => chip.label);

      assert.equal(
        new Set(labels).size,
        labels.length,
        stage.name + " has two chips with the same label"
      );
    });
  });
});

describe("the links on the stages", () => {
  it("gives every link a label and somewhere to go", () => {
    stages.forEach((stage) => {
      if (stage.link) {
        assert.ok(stage.link.label.length > 0, stage.name + " has a link with no label");
        assert.ok(stage.link.href.length > 0, stage.name + " has a link with no address");
      }
    });
  });

  it("points every link at a path on the site or at a full address", () => {
    // The card reads the address to decide between a link inside the site and
    // a link that opens elsewhere, so an address that is neither would render
    // as a broken link.
    const addresses = [
      ...stages.flatMap((stage) => (stage.link ? [stage.link.href] : [])),
      ...stages.flatMap((stage) =>
        stage.chips.flatMap((chip) => (chip.href ? [chip.href] : []))
      ),
    ];

    addresses.forEach((address) => {
      const isPathOnTheSite = address.startsWith("/");
      const isFullAddress = /^https?:\/\//.test(address);

      assert.ok(
        isPathOnTheSite || isFullAddress,
        "the address " + address + " is neither a path on the site nor a full address"
      );
    });
  });
});

describe("stageText", () => {
  it("leaves the copy of a stage without a link alone", () => {
    const stage = findStage((candidate) => !candidate.link, "no stage has no link");

    assert.equal(stageText(stage), stage.body);
  });

  it("swaps the link placeholder for the label of the link", () => {
    const stage = findStage((candidate) => Boolean(candidate.link), "no stage has a link");
    const link = stage.link;
    if (!link) throw new Error("the stage has no link");
    assert.ok(stage.body.includes(LINK_MARK));

    const text = stageText(stage);

    assert.equal(text.includes(LINK_MARK), false);
    assert.ok(text.includes(link.label));
  });

  it("takes the placeholder out even when the stage has no link", () => {
    const stage = { ...stages[0], body: "Before " + LINK_MARK + " after", link: undefined };

    const text = stageText(stage);

    assert.equal(text.includes(LINK_MARK), false);
    assert.ok(text.includes("Before"));
    assert.ok(text.includes("after"));
  });

  it("puts the label of the link where the placeholder was", () => {
    const stage = findStage((candidate) => Boolean(candidate.link), "no stage has a link");
    const link = stage.link;
    if (!link) throw new Error("the stage has no link");

    const [before, after] = stage.body.split(LINK_MARK);

    assert.equal(stageText(stage), before + link.label + after);
  });

  it("marks the link of a stage exactly once, so the whole copy is kept", () => {
    stages.forEach((stage) => {
      const marks = stage.body.split(LINK_MARK).length - 1;

      assert.ok(marks <= 1, stage.name + " marks its link more than once");
      if (stage.link) {
        assert.equal(marks, 1, stage.name + " has a link but does not mark it");
      }
    });
  });
});

// Checks the shape of the career arc on the homepage: the stages run newest
// first, each one names a stage of the software lifecycle, and the copy keeps
// to the house rules. Run with `npm test`.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

const { stages, stageText } = await import("../src/components/Timeline/stages.ts");

// The stages of the lifecycle the arc walks through, in the order they happen.
const expectedOrder = [
  "Building agentic systems",
  "Running software in the cloud",
  "Shipping software",
  "Testing software",
  "Foundations",
];

// Every piece of text on the page, flattened into one string.
function allText(): string {
  const parts: string[] = [];
  stages.forEach((stage) => {
    parts.push(stage.name, stage.years, stage.where, stageText(stage));
    stage.chips.forEach((chip) => parts.push(chip.label));
  });
  return parts.join(" ");
}

describe("the career arc", () => {
  it("runs from what she is doing now back to the start", () => {
    assert.deepEqual(
      stages.map((stage) => stage.name),
      expectedOrder
    );
  });

  it("marks exactly one stage as the current one, and it is the first", () => {
    const now = stages.filter((stage) => stage.now);
    assert.equal(now.length, 1);
    assert.equal(now[0].name, "Building agentic systems");
  });

  it("gives every stage years, a place and at least one chip", () => {
    stages.forEach((stage) => {
      assert.ok(stage.years.length > 0, stage.name + " has no years");
      assert.ok(stage.where.length > 0, stage.name + " has no place");
      assert.ok(stage.chips.length > 0, stage.name + " has no chips");
      assert.ok(stageText(stage).length > 0, stage.name + " has no copy");
    });
  });

  it("keeps the hackathon out of the timeline", () => {
    assert.ok(!/hackathon/i.test(allText()));
  });

  it("does not present SurveyMonkey as where she works now", () => {
    const current = stages.find((stage) => stage.now);
    assert.ok(current);
    assert.ok(!/surveymonkey/i.test(current.where));
  });

  it("keeps the copy plain: no em dashes and no contrast phrasing", () => {
    const text = allText();
    assert.ok(!text.includes("\u2014"), "found an em dash");
    assert.ok(!text.includes("\u2013"), "found an en dash");
    assert.ok(!/, not /i.test(text), "found a contrast phrase");
    assert.ok(!/\bnot\b[^.]*\bbut\b/i.test(text), "found a contrast phrase");
  });
});

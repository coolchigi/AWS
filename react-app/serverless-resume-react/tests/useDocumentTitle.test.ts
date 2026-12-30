// Checks the search metadata a crawler or a link preview reads: the document
// title and the description tags. Run with `npm test`.
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

// A tiny stand-in for the parts of the DOM the hook touches.
class FakeMetaElement {
  attributes: Record<string, string>;

  constructor(attributes: Record<string, string>) {
    this.attributes = attributes;
  }

  setAttribute(name: string, value: string): void {
    this.attributes[name] = value;
  }

  getAttribute(name: string): string | null {
    return this.attributes[name] ?? null;
  }
}

class FakeHead {
  metas: FakeMetaElement[] = [];

  querySelector(selector: string): FakeMetaElement | null {
    const match = /^meta\[(name|property)="(.*)"\]$/.exec(selector);
    if (!match) return null;
    const [, attribute, key] = match;
    return this.metas.find((meta) => meta.getAttribute(attribute) === key) ?? null;
  }

  appendChild(meta: FakeMetaElement): void {
    this.metas.push(meta);
  }
}

const head = new FakeHead();

// The hook reads the head of the document, so it is set up before the import.
globalThis.document = {
  head,
  title: "",
  createElement: () => new FakeMetaElement({}),
} as unknown as Document;

// The default description from index.html, in place before the import reads it.
head.metas.push(
  new FakeMetaElement({
    name: "description",
    content:
      "Chigozirim Eke is a systems engineer who designs cloud infrastructure, builds full-stack projects on AWS and writes about serverless, AI agents and DevOps.",
  })
);

const { DEFAULT_DESCRIPTION, SITE_NAME, applyDocumentMeta, withSiteName } = await import(
  "../src/hooks/useDocumentTitle.ts"
);

function contentOf(attribute: "name" | "property", key: string): string | null {
  return head.querySelector(`meta[${attribute}="${key}"]`)?.getAttribute("content") ?? null;
}

beforeEach(() => {
  head.metas = [];
  document.title = "";
});

describe("withSiteName", () => {
  it("puts the site name after the page title", () => {
    assert.equal(withSiteName("Projects"), `Projects | ${SITE_NAME}`);
  });
});

describe("applyDocumentMeta", () => {
  it("sets the document title and the title tags", () => {
    applyDocumentMeta({ title: "Projects | Chigozirim Eke", type: "website" });

    assert.equal(document.title, "Projects | Chigozirim Eke");
    assert.equal(contentOf("property", "og:title"), "Projects | Chigozirim Eke");
    assert.equal(contentOf("name", "twitter:title"), "Projects | Chigozirim Eke");
    assert.equal(contentOf("property", "og:type"), "website");
  });

  it("sets the description tags from the page description", () => {
    applyDocumentMeta({ title: "Projects", description: "Projects by Chigozirim Eke." });

    assert.equal(contentOf("name", "description"), "Projects by Chigozirim Eke.");
    assert.equal(contentOf("property", "og:description"), "Projects by Chigozirim Eke.");
    assert.equal(contentOf("name", "twitter:description"), "Projects by Chigozirim Eke.");
  });

  it("falls back to the description from index.html", () => {
    assert.ok(DEFAULT_DESCRIPTION.length > 0);

    applyDocumentMeta({ title: "Projects" });

    assert.equal(contentOf("name", "description"), DEFAULT_DESCRIPTION);
    assert.equal(contentOf("property", "og:description"), DEFAULT_DESCRIPTION);
  });

  it("adds a tag that is missing from the head", () => {
    applyDocumentMeta({ title: "Projects", type: "website" });

    assert.equal(contentOf("property", "og:type"), "website");
  });
});

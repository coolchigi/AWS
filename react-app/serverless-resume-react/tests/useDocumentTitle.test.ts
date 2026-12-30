// Checks the search metadata a crawler or a link preview reads: the document
// title and the description tags. Run with `npm test`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { beforeEach, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// The default description is the one in index.html. It is read from the file
// rather than copied into this test, so a change to the wording in index.html
// does not break the test, and a change to the hook does.
const appRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const indexHtml = readFileSync(join(appRoot, "index.html"), "utf8");

function descriptionFromIndexHtml(): string {
  const tag = indexHtml.match(/<meta\b[^>]*\bname="description"[^>]*>/);
  assert.ok(tag, "index.html has no meta description tag");

  const content = tag[0].match(/\bcontent="([^"]*)"/);
  assert.ok(content, "the meta description tag in index.html has no content");

  return content[1];
}

const descriptionInIndexHtml = descriptionFromIndexHtml();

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
    content: descriptionInIndexHtml,
  })
);

const { DEFAULT_DESCRIPTION, HOME_TITLE, SITE_NAME, applyDocumentMeta, withSiteName } =
  await import("../src/hooks/useDocumentTitle.ts");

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

  it("appends the site name to a title that already carries it", () => {
    assert.equal(withSiteName(`Projects | ${SITE_NAME}`), `Projects | ${SITE_NAME} | ${SITE_NAME}`);
  });

  it("adds the separator even when the title is empty", () => {
    assert.equal(withSiteName(""), ` | ${SITE_NAME}`);
  });

  it("leaves the home page title as the site name on its own", () => {
    assert.equal(HOME_TITLE, SITE_NAME);
    assert.equal(HOME_TITLE.includes(" | "), false);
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
    assert.equal(DEFAULT_DESCRIPTION, descriptionInIndexHtml);
    assert.ok(DEFAULT_DESCRIPTION.length > 0);

    applyDocumentMeta({ title: "Projects" });

    assert.equal(contentOf("name", "description"), DEFAULT_DESCRIPTION);
    assert.equal(contentOf("property", "og:description"), DEFAULT_DESCRIPTION);
    assert.equal(contentOf("name", "twitter:description"), DEFAULT_DESCRIPTION);
  });

  it("falls back to the default description when the page description is empty", () => {
    applyDocumentMeta({ title: "Projects", description: "" });

    assert.equal(contentOf("name", "description"), DEFAULT_DESCRIPTION);
    assert.equal(contentOf("property", "og:description"), DEFAULT_DESCRIPTION);
    assert.equal(contentOf("name", "twitter:description"), DEFAULT_DESCRIPTION);
  });

  it("adds a tag that is missing from the head", () => {
    applyDocumentMeta({ title: "Projects", type: "website" });

    assert.equal(contentOf("property", "og:type"), "website");
  });

  it("sets the type a blog post asks for", () => {
    applyDocumentMeta({ title: "A post | Chigozirim Eke", type: "article" });

    assert.equal(contentOf("property", "og:type"), "article");
  });

  it("leaves the title and the type alone when the page gives none", () => {
    document.title = "Untouched";
    head.metas.push(new FakeMetaElement({ property: "og:type", content: "website" }));

    applyDocumentMeta({ title: "" });

    assert.equal(document.title, "Untouched");
    assert.equal(contentOf("property", "og:type"), "website");
  });

  it("writes no description tags when there is no description to write", async () => {
    // A head without a description tag is what the hook sees when index.html
    // has no description in it. The query on the import asks for a fresh copy
    // of the module, so it reads the head as it is now.
    const emptyHead = new FakeHead();
    const realDocument = globalThis.document;

    globalThis.document = {
      head: emptyHead,
      title: "",
      createElement: () => new FakeMetaElement({}),
    } as unknown as Document;

    try {
      // The specifier is built at run time, so the module is loaded afresh
      // with the head as it is now rather than the one from above.
      const fresh = await import(`../src/hooks/useDocumentTitle.ts?without-a-default`);

      assert.equal(fresh.DEFAULT_DESCRIPTION, "");

      fresh.applyDocumentMeta({ title: "Projects" });

      assert.equal(emptyHead.querySelector('meta[name="description"]'), null);
      assert.equal(emptyHead.querySelector('meta[property="og:description"]'), null);
      assert.equal(emptyHead.querySelector('meta[name="twitter:description"]'), null);
    } finally {
      globalThis.document = realDocument;
    }
  });
});

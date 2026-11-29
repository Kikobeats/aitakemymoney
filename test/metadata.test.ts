import assert from "node:assert/strict";
import { test } from "node:test";

import { createMetadata } from "../lib/metadata.ts";

test("search and social metadata use the same title, description and URL", () => {
  const page = { title: "Title", description: "Description", path: "/page" };
  const { title, description, alternates, openGraph, twitter } = createMetadata(page);

  assert.deepEqual(title, { absolute: page.title });
  assert.equal(description, page.description);
  assert.equal(alternates?.canonical, page.path);
  assert.equal(openGraph?.url, page.path);
  for (const card of [openGraph, twitter]) {
    assert.equal(card?.title, page.title);
    assert.equal(card?.description, page.description);
  }
});

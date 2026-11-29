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

test("a shared setup keeps its own link and image, but search engines use the homepage", () => {
  const image = { url: "/image.png", alt: "Alt", type: "image/png", width: 1200, height: 630 };
  const { alternates, openGraph, twitter } = createMetadata({
    title: "Title",
    description: "Description",
    path: "/",
    sharePath: "/?plan=claude-pro",
    image,
  });

  assert.equal(alternates?.canonical, "/");
  assert.equal(openGraph?.url, "/?plan=claude-pro");
  assert.deepEqual(openGraph?.images, [image]);
  assert.deepEqual(twitter?.images, [image]);
});

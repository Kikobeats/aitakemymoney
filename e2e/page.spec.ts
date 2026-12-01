import { expect, test, type Page } from "@playwright/test";

const EXAMPLES = [
  {
    plan: "Claude Ultra ($200)",
    model: "Claude Opus 5.5",
    effort: "medium",
    answer: "Keep Claude Ultra ($200).",
    text: "Keep using Claude Opus 5.5 at medium.",
  },
  {
    plan: "Claude Ultra ($200)",
    model: "Claude Opus 5.5",
    effort: "max",
    answer: "Switch to ChatGPT Pro ($200).",
    text: "Use GPT-6.2 Astra at high.",
  },
  {
    plan: "Google AI Pro ($20)",
    model: "Gemini 4 Neon",
    effort: "medium",
    answer: "Hold Google AI Pro ($20).",
    text: "Close call:",
  },
  {
    plan: "Claude Max ($100)",
    model: "Claude Fable 5.2",
    effort: "medium",
    answer: "Usage unknown for Claude Fable 5.2.",
    text: "Not compared:",
  },
  {
    plan: "ChatGPT Pro ($100)",
    model: "GPT-6.2 Sol",
    effort: "high",
    answer: "Keep ChatGPT Pro ($100).",
    text: "These are the mid-range models",
  },
];

const choose = async (page: Page, label: string, option: string) => {
  const select = page.getByRole("combobox", { name: label });
  if ((await select.textContent())?.includes(option)) return;
  await select.click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
};

const expectNoOverflow = async (page: Page) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
};

for (const width of [375, 1280]) {
  test(`both pages work at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");

    for (const { plan, model, effort, answer, text } of EXAMPLES) {
      await choose(page, "I pay for", plan);
      await choose(page, "and use", model);
      await page.getByRole("button", { name: effort, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(answer);
      await expect(page.getByText(text).first()).toBeVisible();
      await expectNoOverflow(page);
    }

    await page.getByText("How we choose and where the data comes from").click();
    await expect(page.getByRole("link", { name: "points.json" })).toBeVisible();
    await expectNoOverflow(page);

    await page.getByRole("link", { name: "Top picks" }).click();
    await expect(page).toHaveURL(/\/top\?plan=chatgpt-pro-100&/);
    for (const level of ["High-end", "Mid-range", "Small"]) {
      await expect(page.getByRole("heading", { name: `${level} models` })).toBeVisible();
    }
    await expectNoOverflow(page);
    expect(errors).toEqual([]);
  });
}

test("the plan can be changed with only the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("combobox", { name: "I pay for" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Switch to ChatGPT Plus ($20).",
  );
});

test("a shared link opens its setup, and changes update the link", async ({ page }) => {
  await page.goto("/?plan=claude-ultra&model=claude-opus-5-5&effort=max");
  await page.waitForLoadState("networkidle");
  const answer = page.getByRole("heading", { level: 1 });
  await expect(answer).toHaveText("Switch to ChatGPT Pro ($200).");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /\/setup\/claude-ultra\/claude-opus-5-5\/max\/preview\.png$/,
  );

  await page.getByRole("button", { name: "low", exact: true }).click();
  await expect(page).toHaveURL("/?plan=claude-ultra&model=claude-opus-5-5&effort=low");
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(answer).toHaveText("Keep Claude Ultra ($200).");

  await page.getByRole("link", { name: "Top picks" }).click();
  await page.waitForURL((url) => url.pathname === "/top");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Check my plan" }).click();
  await page.waitForURL((url) => url.pathname === "/");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("button", { name: "low", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function render(preview: string) {
  vi.stubEnv("VITE_DRIVIN_PREVIEW", preview);
  const { default: Technologies } = await import("../components/Technologies");
  const page = document.createElement("div");
  page.innerHTML = renderToStaticMarkup(<Technologies />);
  return page;
}

it("keeps the private installer out of ordinary builds", async () => {
  const page = await render("");
  expect(page.querySelector("a[download]")).toBeNull();
  expect(page.querySelector(".ht-cta")?.textContent).toContain("View beta details");
  expect(page.querySelector("#download")?.textContent).toContain("Public downloads are closed");
  expect(page.innerHTML).not.toContain(".dmg");
  expect(page.querySelector("#results")?.textContent).toContain("14 of 15");
  expect(page.querySelectorAll("h1 .scramble-slot").length).toBe(6);
});

it("links straight to the disk image in a local preview", async () => {
  const page = await render("local");
  const file = page.querySelector("a[download]");
  expect(file?.getAttribute("download")).toBe("DRIVIN-1.0.0-beta.1.dmg");
  expect(file?.getAttribute("href")).toBe(
    import.meta.env.BASE_URL + "downloads/DRIVIN-1.0.0-beta.1.dmg",
  );
  expect(page.querySelector("#download code")?.textContent).toMatch(/^[0-9a-f]{64}$/);
});

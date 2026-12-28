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

it.each(["", "local"])("links to the public Mac release in mode %s", async (preview) => {
  const page = await render(preview);
  const file = page.querySelector("a[download]");
  const name = "DRIVIN-1.0.0-beta.1-mac-arm64.dmg";
  expect(file?.getAttribute("download")).toBe(name);
  expect(file?.getAttribute("href")).toBe(
    "https://github.com/heimerstudios/heimerstudios.github.io/releases/download/drivin-v1.0.0-beta.1/" +
      name,
  );
  expect(page.querySelector("#download code")?.textContent).toBe(
    "1458649a6ab5acbcb850f81b3312770402c005914141bf5f0033fe54edb1ad5a",
  );
  expect(page.querySelector("#download")?.textContent).toContain("not notarized");
  expect(page.querySelector("#results")?.textContent).toContain("14 of 15");
  expect(page.querySelectorAll("h1 .scramble-slot").length).toBe(6);
});

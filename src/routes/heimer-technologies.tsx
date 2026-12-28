import { createFileRoute } from "@tanstack/react-router";
import "@fontsource/inter/400";
import "@fontsource/inter/500";
import "@fontsource/inter/600";
import Technologies from "../components/Technologies";

export const Route = createFileRoute("/heimer-technologies")({
  head: () => ({
    meta: [
      { title: "DRIVIN for Blender — Heimer Technologies" },
      {
        name: "description",
        content:
          "Explore DRIVIN for macOS and Blender. See how asset imports work, review local benchmarks and check beta requirements.",
      },
      ...(import.meta.env["VITE_DRIVIN_PREVIEW"] === "local"
        ? [{ name: "robots", content: "noindex, nofollow" }]
        : []),
    ],
  }),
  component: Technologies,
});

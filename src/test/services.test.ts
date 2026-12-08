import { describe, expect, it } from "vitest";
import { SERVICES } from "@/components/services";
import { SERVICE_WORKS } from "@/components/works";

describe("Service catalog", () => {
  it("uses the requested top-to-bottom service order", () => {
    expect(SERVICES.map(service => service.title)).toEqual([
      "Video Editing", "3D Animation", "VFX", "Motion Graphic", "Graphic Designing", "Brand Identity",
    ]);
  });

  it("leaves Brand Identity without placeholder media", () => {
    expect(SERVICE_WORKS["Brand Identity"]).toEqual([]);
  });

  it("leaves VFX without placeholder media", () => {
    expect(SERVICE_WORKS["VFX"]).toEqual([]);
  });
});
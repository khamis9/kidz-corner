import { describe, expect, it } from "vitest";
import { buildDirectionsUrl, isValidDirectionsUrl } from "./directions";

describe("isValidDirectionsUrl", () => {
  it("accepts a maps.app.goo.gl share link", () => {
    expect(isValidDirectionsUrl("https://maps.app.goo.gl/XZcq713yvTqS2FRV6")).toBe(true);
  });

  it("accepts a goo.gl short link", () => {
    expect(isValidDirectionsUrl("https://goo.gl/maps/abc123")).toBe(true);
  });

  it("accepts a full google.com/maps URL", () => {
    expect(isValidDirectionsUrl("https://www.google.com/maps/place/Some+Place/@6.5,3.4,15z")).toBe(true);
  });

  it("accepts the bare google.com host (no www)", () => {
    expect(isValidDirectionsUrl("https://google.com/maps?q=lagos")).toBe(true);
  });

  it("rejects a google.com URL that isn't a /maps path", () => {
    expect(isValidDirectionsUrl("https://www.google.com/search?q=lagos")).toBe(false);
  });

  it("rejects a non-Google host", () => {
    expect(isValidDirectionsUrl("https://evil.example.com/maps")).toBe(false);
  });

  it("rejects a javascript: URL", () => {
    expect(isValidDirectionsUrl("javascript:alert(1)")).toBe(false);
  });

  it("rejects garbage input", () => {
    expect(isValidDirectionsUrl("not a url")).toBe(false);
    expect(isValidDirectionsUrl("")).toBe(false);
  });
});

describe("buildDirectionsUrl", () => {
  it("uses the owner's directions_url when set", () => {
    const url = buildDirectionsUrl({
      directions_url: "https://maps.app.goo.gl/XZcq713yvTqS2FRV6",
      address: "12 Fun Street, Lagos",
    });
    expect(url).toBe("https://maps.app.goo.gl/XZcq713yvTqS2FRV6");
  });

  it("falls back to an address-search link when directions_url is null", () => {
    const url = buildDirectionsUrl({ directions_url: null, address: "12 Fun Street, Lagos" });
    expect(url).toBe("https://www.google.com/maps/search/?api=1&query=12%20Fun%20Street%2C%20Lagos");
  });

  it("URL-encodes special characters in the fallback address", () => {
    const url = buildDirectionsUrl({ directions_url: null, address: "Plot 15 & 16, Oniru Road" });
    expect(url).toContain(encodeURIComponent("Plot 15 & 16, Oniru Road"));
  });
});

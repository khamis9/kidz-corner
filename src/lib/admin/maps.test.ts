import { describe, expect, it } from "vitest";
import { extractMapsEmbedSrc } from "./maps";

const REAL_IFRAME = `<iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>`;

describe("extractMapsEmbedSrc", () => {
  it("extracts the src from a full iframe embed snippet", () => {
    expect(extractMapsEmbedSrc(REAL_IFRAME)).toBe("https://www.google.com/maps/embed?pb=!1m18!1m12");
  });

  it("accepts a bare google.com/maps URL pasted directly", () => {
    expect(extractMapsEmbedSrc("https://www.google.com/maps/embed?pb=abc")).toBe(
      "https://www.google.com/maps/embed?pb=abc",
    );
  });

  it("accepts the bare google.com host (no www)", () => {
    expect(extractMapsEmbedSrc("https://google.com/maps?q=lagos")).toBe("https://google.com/maps?q=lagos");
  });

  it("rejects a non-Google host, even if it looks map-ish", () => {
    expect(extractMapsEmbedSrc("https://evil.example.com/maps/embed")).toBeNull();
  });

  it("rejects a Google URL that isn't a /maps path (open redirect style)", () => {
    expect(extractMapsEmbedSrc("https://www.google.com/search?q=lagos")).toBeNull();
  });

  it("rejects an iframe whose src points off Google Maps", () => {
    const badIframe = `<iframe src="https://evil.example.com/x"></iframe>`;
    expect(extractMapsEmbedSrc(badIframe)).toBeNull();
  });

  it("rejects garbage input", () => {
    expect(extractMapsEmbedSrc("not a url at all")).toBeNull();
    expect(extractMapsEmbedSrc("")).toBeNull();
  });

  it("rejects a javascript: URL", () => {
    expect(extractMapsEmbedSrc("javascript:alert(1)")).toBeNull();
  });
});

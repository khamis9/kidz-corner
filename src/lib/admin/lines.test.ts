import { describe, expect, it } from "vitest";
import { cleanLines, parseTextareaLines } from "./lines";

describe("cleanLines", () => {
  it("trims each line", () => {
    expect(cleanLines(["  Balloons  ", "Cake "])).toEqual(["Balloons", "Cake"]);
  });

  it("drops lines that are blank after trimming", () => {
    expect(cleanLines(["Balloons", "   ", "", "Cake"])).toEqual(["Balloons", "Cake"]);
  });

  it("caps a line at the max length", () => {
    const long = "x".repeat(250);
    expect(cleanLines([long], 200)).toEqual([long.slice(0, 200)]);
  });

  it("leaves short lines under the cap untouched", () => {
    expect(cleanLines(["Balloons"], 200)).toEqual(["Balloons"]);
  });

  it("returns an empty array for all-blank input", () => {
    expect(cleanLines(["", "  ", "\t"])).toEqual([]);
  });
});

describe("parseTextareaLines", () => {
  it("splits on newlines and cleans each line", () => {
    expect(parseTextareaLines("Balloons\n  Cake  \n\nBalloon arch\n")).toEqual(["Balloons", "Cake", "Balloon arch"]);
  });

  it("handles a single-line value", () => {
    expect(parseTextareaLines("Cake only")).toEqual(["Cake only"]);
  });

  it("returns an empty array for empty input", () => {
    expect(parseTextareaLines("")).toEqual([]);
  });
});

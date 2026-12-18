import { describe, expect, it } from "vitest";
import { safeNext } from "./safeNext";

describe("safeNext", () => {
  it("keeps paths of this site", () => {
    expect(safeNext("/marte?sol=10")).toBe("/marte?sol=10");
  });
  it.each([null, "", "https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)"])("falls back for %s", (next) => {
    expect(safeNext(next)).toBe("/cuenta");
  });
});

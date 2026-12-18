import { describe, expect, it } from "vitest";
import { assertTestDatabase } from "./test-db.mts";

describe("test database guard", () => {
  it("refuses any database whose name does not end in _test", () => {
    expect(() => assertTestDatabase("postgresql://nasa:nasa@localhost:5433/nasa_explorer")).toThrow(/Refusing/);
    expect(() => assertTestDatabase("postgresql://u:p@db.example.com/prod?schema=public")).toThrow(/Refusing/);
    expect(() => assertTestDatabase("postgresql://nasa:nasa@localhost:5433/nasa_explorer_test?schema=public")).not.toThrow();
  });
});

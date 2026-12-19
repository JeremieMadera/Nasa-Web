import axe from "axe-core";
import { expect } from "vitest";

/**
 * Runs axe-core on what a test rendered. Two rules are left to the real-browser audit:
 * color contrast (jsdom has no layout or fonts) and "region" (pages render here without the
 * Layout, which is what provides the <main> landmark).
 */
export async function expectNoA11yViolations(root: Element = document.body) {
  const result = await axe.run(root, { rules: { "color-contrast": { enabled: false }, region: { enabled: false } } });
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
}

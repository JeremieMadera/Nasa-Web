import { z } from "zod";
import { HttpError } from "./http-error.js";

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "must be a date in YYYY-MM-DD format")
  .refine((s) => !Number.isNaN(Date.parse(s)), "must be a valid date");

/** Parses req.query (or params) or throws a 400 with the first problem. */
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path.join(".");
    throw new HttpError(400, field ? `${field} ${issue.message}` : issue?.message ?? "Invalid request");
  }
  return result.data;
}

/** Today in US Eastern time, which is what NASA's date-based APIs use. */
export const nasaToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

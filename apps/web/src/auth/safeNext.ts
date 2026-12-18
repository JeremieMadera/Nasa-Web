/** Only same-site paths, so ?next= cannot send users to another website. */
export function safeNext(next: string | null, fallback = "/cuenta"): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}

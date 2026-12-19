import { vi } from "vitest";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/lib/prisma";
import { clearMemoryCache } from "../src/lib/cache";

export { app, prisma };

/** Empty the tables the tests write to (planets stay: they are seeded once). */
export async function resetDb() {
  await prisma.$executeRawUnsafe(`TRUNCATE "ObservingSite", "Favorite", "User", "ApiCache" CASCADE`);
  clearMemoryCache();
}

let n = 0;
/** A supertest agent (keeps cookies) signed in as a fresh user. */
export async function signedInAgent(email = `user${++n}@test.dev`, password = "orbita-lunar-42") {
  const agent = request.agent(app);
  const res = await agent.post("/api/auth/register").send({ email, password });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, user: res.body.user as { id: string; email: string } };
}

/** Replace global fetch (what the NASA client uses) for one test. */
export function mockFetch(impl: (url: URL) => Response | Promise<Response>) {
  const fn = vi.fn(async (input: string | URL | Request) => impl(new URL(input instanceof Request ? input.url : input.toString())));
  vi.stubGlobal("fetch", fn);
  return fn;
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

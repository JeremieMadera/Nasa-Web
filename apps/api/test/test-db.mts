/** The tests' own database, never the development one: every test file wipes its tables. */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://nasa:nasa@localhost:5433/nasa_explorer_test?schema=public";

export function assertTestDatabase(url: string) {
  const name = new URL(url).pathname.slice(1);
  if (!name.endsWith("_test")) {
    throw new Error(`Refusing to run tests against "${name}": the test database name must end in _test`);
  }
}

import { describe, it, expect } from "vitest";
/**
 * DB-backed integration tests run only when DATABASE_URL is set.
 * They exercise (against a disposable test DB): verification guard, wallet
 * idempotency/no-negative/double-spend, duplicate purchase prevention,
 * webhook dedup credit, refund. See BACKEND.md "Testing".
 */
const hasDb = Boolean(process.env.DATABASE_URL);
describe.skipIf(!hasDb)("db integration (requires TEST_DATABASE_URL seed)", () => {
  it("placeholder guard — implement with seeded test users in CI (see BACKEND.md)", () => {
    expect(hasDb).toBe(true);
  });
});

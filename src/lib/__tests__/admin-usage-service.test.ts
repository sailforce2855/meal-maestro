import { expect, it, vi } from "vitest";

vi.mock("@/db", () => ({ db: {} }));

import { endOfRange } from "@/lib/admin-usage-service";

it("includes the whole last day of a range", () => {
  expect(endOfRange("2026-12-29").toISOString()).toBe("2026-12-29T23:59:59.999Z");
  expect(endOfRange("2026-12-29T10:00:00Z").toISOString()).toBe(
    "2026-12-29T10:00:00.000Z"
  );
});

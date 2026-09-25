import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Repo } from "./index";
import type { SupabaseStoreRepo as SupabaseStoreRepoType } from "./supabase-store";

// Pure type-level contract check, zero runtime cost: if SupabaseStoreRepo
// ever drifts from the Repo interface, this line fails to compile and
// `astro check`/`tsc` catches it — nothing here is ever instantiated or
// executed, so it needs no env vars and makes no network call.
type _SupabaseStoreRepoSatisfiesRepo = SupabaseStoreRepoType extends Repo ? true : never;
const _typeContractCheck: _SupabaseStoreRepoSatisfiesRepo = true;
void _typeContractCheck;

/**
 * Testing approach (see the migration summary for the full write-up):
 *
 * 1. A compile-time-only interface-contract check — `SupabaseStoreRepo`
 *    must be structurally assignable to `Repo`. This duplicates what
 *    `class SupabaseStoreRepo implements Repo` already enforces in
 *    supabase-store.ts, but makes the guarantee an explicit, independently
 *    discoverable test rather than something only visible by reading the
 *    class declaration.
 * 2. Mocked-client tests for the query-building logic: `@supabase/supabase-js`
 *    is mocked so no network call or real credential is ever needed, and
 *    each Repo method is checked against the exact table/column/filter
 *    calls it should have made. This does NOT verify the mock's shape
 *    matches the real Supabase client/Postgres behavior — that can only be
 *    verified against a real project, which is deliberately out of scope
 *    for an automated test suite that has to run without live credentials.
 */

interface MockCall {
  table: string;
  op: string;
  arg1?: unknown;
  arg2?: unknown;
}

function createMockClient(finalResult: { data: unknown; error: unknown } = { data: [], error: null }) {
  const calls: MockCall[] = [];

  function makeChain(table: string) {
    const chain: Record<string, unknown> = {
      select: (cols?: unknown) => {
        calls.push({ table, op: "select", arg1: cols });
        return chain;
      },
      insert: (row: unknown) => {
        calls.push({ table, op: "insert", arg1: row });
        return chain;
      },
      update: (data: unknown) => {
        calls.push({ table, op: "update", arg1: data });
        return chain;
      },
      delete: () => {
        calls.push({ table, op: "delete" });
        return chain;
      },
      eq: (col: string, val: unknown) => {
        calls.push({ table, op: "eq", arg1: col, arg2: val });
        return chain;
      },
      order: (col: string, opts: unknown) => {
        calls.push({ table, op: "order", arg1: col, arg2: opts });
        return chain;
      },
      single: () => {
        calls.push({ table, op: "single" });
        return Promise.resolve(finalResult);
      },
      maybeSingle: () => {
        calls.push({ table, op: "maybeSingle" });
        return Promise.resolve(finalResult);
      },
      // supabase-js query builders are themselves thenable — `await query`
      // with no terminal method resolves the built request.
      then: (resolve: (value: unknown) => unknown) => resolve(finalResult),
    };
    return chain;
  }

  const client = {
    from: (table: string) => {
      calls.push({ table, op: "from" });
      return makeChain(table);
    },
  };

  return { client, calls };
}

let mockReadClient: ReturnType<typeof createMockClient>;
let mockWriteClient: ReturnType<typeof createMockClient>;
let nextResult: { data: unknown; error: unknown };

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => {
    // The constructor calls createClient() twice (read client, then write
    // client), in that order — hand back a fresh mock each time, wired to
    // whatever this test's `nextResult` currently is.
    const mock = createMockClient(nextResult);
    if (!mockReadClient) {
      mockReadClient = mock;
    } else {
      mockWriteClient = mock;
    }
    return mock.client;
  }),
}));

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_ANON_KEY", "anon-key");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-role-key");
  mockReadClient = undefined as unknown as ReturnType<typeof createMockClient>;
  mockWriteClient = undefined as unknown as ReturnType<typeof createMockClient>;
  nextResult = { data: [], error: null };
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("interface contract", () => {
  it("SupabaseStoreRepo satisfies the Repo interface (see the type-level check above this describe block)", () => {
    expect(_typeContractCheck).toBe(true);
  });

  it("requires the three Supabase env vars to construct, throwing a clear message if missing", async () => {
    vi.unstubAllEnvs();
    const { SupabaseStoreRepo } = await import("./supabase-store");
    expect(() => new SupabaseStoreRepo()).toThrow(/SUPABASE_URL/);
  });
});

describe("query-building: list()", () => {
  it("listToys() selects * from toys ordered by sort_order", async () => {
    const { SupabaseStoreRepo } = await import("./supabase-store");
    const repo = new SupabaseStoreRepo();
    await repo.listToys();
    const calls = mockReadClient.calls;
    expect(calls.some((c) => c.op === "from" && c.table === "toys")).toBe(true);
    expect(calls.some((c) => c.op === "select" && c.table === "toys")).toBe(true);
    expect(calls.some((c) => c.op === "order" && c.arg1 === "sort_order")).toBe(true);
  });

  it("listEvents() does not order by sort_order (Event has no such column)", async () => {
    const { SupabaseStoreRepo } = await import("./supabase-store");
    const repo = new SupabaseStoreRepo();
    await repo.listEvents();
    const calls = mockReadClient.calls;
    expect(calls.some((c) => c.op === "from" && c.table === "events")).toBe(true);
    expect(calls.some((c) => c.op === "order")).toBe(false);
  });

  it("listReviews() does not order by sort_order either", async () => {
    const { SupabaseStoreRepo } = await import("./supabase-store");
    const repo = new SupabaseStoreRepo();
    await repo.listReviews();
    expect(mockReadClient.calls.some((c) => c.op === "order")).toBe(false);
  });
});

describe("query-building: get()", () => {
  it("getToy(id) filters by id and uses maybeSingle (so a miss returns null, not an error)", async () => {
    nextResult = { data: null, error: null };
    const { SupabaseStoreRepo } = await import("./supabase-store");
    const repo = new SupabaseStoreRepo();
    const result = await repo.getToy("nonexistent-id");
    expect(result).toBeNull();
    const calls = mockReadClient.calls;
    expect(calls.some((c) => c.op === "eq" && c.arg1 === "id" && c.arg2 === "nonexistent-id")).toBe(true);
    expect(calls.some((c) => c.op === "maybeSingle")).toBe(true);
  });
});

describe("query-building: create()", () => {
  it("createToyCategory() inserts a row with a generated UUID id via the write client", async () => {
    nextResult = { data: { id: "placeholder" }, error: null };
    const { SupabaseStoreRepo } = await import("./supabase-store");
    const repo = new SupabaseStoreRepo();
    await repo.createToyCategory({ name: "Puzzles", slug: "puzzles", sort_order: 0 });
    const insertCall = mockWriteClient.calls.find((c) => c.op === "insert");
    expect(insertCall).toBeDefined();
    const row = insertCall!.arg1 as { id: string; name: string };
    expect(row.name).toBe("Puzzles");
    expect(row.id).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("query-building: update()", () => {
  it("updateToy() updates via the write client and filters by id", async () => {
    nextResult = { data: { id: "toy-1", name: "Updated" }, error: null };
    const { SupabaseStoreRepo } = await import("./supabase-store");
    const repo = new SupabaseStoreRepo();
    await repo.updateToy("toy-1", { name: "Updated" });
    const calls = mockWriteClient.calls;
    expect(calls.some((c) => c.op === "update")).toBe(true);
    expect(calls.some((c) => c.op === "eq" && c.arg2 === "toy-1")).toBe(true);
  });

  it("throws 'Not found' when the update matches no row", async () => {
    nextResult = { data: null, error: null };
    const { SupabaseStoreRepo } = await import("./supabase-store");
    const repo = new SupabaseStoreRepo();
    await expect(repo.updateToy("missing", { name: "x" })).rejects.toThrow(/Not found in toys/);
  });
});

describe("query-building: delete()", () => {
  it("deleteReview() deletes via the write client, filtered by id", async () => {
    nextResult = { data: null, error: null };
    const { SupabaseStoreRepo } = await import("./supabase-store");
    const repo = new SupabaseStoreRepo();
    await repo.deleteReview("review-1");
    const calls = mockWriteClient.calls;
    expect(calls.some((c) => c.op === "delete")).toBe(true);
    expect(calls.some((c) => c.op === "eq" && c.arg2 === "review-1")).toBe(true);
  });
});

describe("query-building: reorder()", () => {
  it("reorderGalleryImages() issues one sort_order update per id, in the given order", async () => {
    nextResult = { data: null, error: null };
    const { SupabaseStoreRepo } = await import("./supabase-store");
    const repo = new SupabaseStoreRepo();
    await repo.reorderGalleryImages(["c", "a", "b"]);
    const updateCalls = mockWriteClient.calls.filter((c) => c.op === "update");
    expect(updateCalls).toHaveLength(3);
    expect(updateCalls.map((c) => (c.arg1 as { sort_order: number }).sort_order)).toEqual([0, 1, 2]);
  });
});

describe("query-building: settings", () => {
  it("getSettings() reads the single row (id=1) via the read client and strips the id column", async () => {
    nextResult = { data: { id: 1, business_name: "Kidz Corner" }, error: null };
    const { SupabaseStoreRepo } = await import("./supabase-store");
    const repo = new SupabaseStoreRepo();
    const settings = await repo.getSettings();
    expect(settings).not.toHaveProperty("id");
    expect((settings as { business_name: string }).business_name).toBe("Kidz Corner");
    expect(mockReadClient.calls.some((c) => c.op === "eq" && c.arg2 === 1)).toBe(true);
  });

  it("updateSettings() writes via the write client, filtered to id=1", async () => {
    nextResult = { data: { id: 1, business_name: "New Name" }, error: null };
    const { SupabaseStoreRepo } = await import("./supabase-store");
    const repo = new SupabaseStoreRepo();
    await repo.updateSettings({ business_name: "New Name" } as never);
    const calls = mockWriteClient.calls;
    expect(calls.some((c) => c.op === "update")).toBe(true);
    expect(calls.some((c) => c.op === "eq" && c.arg2 === 1)).toBe(true);
  });
});

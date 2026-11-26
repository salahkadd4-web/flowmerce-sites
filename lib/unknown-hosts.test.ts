import { createUnknownHosts, lookupKnownHost } from "@/lib/unknown-hosts";

function clock(start = 0) {
  let now = start;
  return { now: () => now, advance: (ms: number) => (now += ms) };
}

describe("createUnknownHosts", () => {
  it("oublie le plus ancien au-delà du plafond", () => {
    const memory = createUnknownHosts({ max: 2, ttlMs: 1000, now: clock().now });
    memory.remember("a");
    memory.remember("b");
    memory.remember("c");
    expect(memory.size()).toBe(2);
    expect(memory.has("a")).toBe(false);
    expect(memory.has("b")).toBe(true);
    expect(memory.has("c")).toBe(true);
  });

  it("oublie un hôte après le délai", () => {
    const time = clock();
    const memory = createUnknownHosts({ max: 10, ttlMs: 1000, now: time.now });
    memory.remember("a");
    time.advance(999);
    expect(memory.has("a")).toBe(true);
    time.advance(2);
    expect(memory.has("a")).toBe(false);
  });
});

describe("forget", () => {
  it("oublie un hôte tout de suite (site publié entre-temps)", () => {
    const memory = createUnknownHosts({ max: 10, ttlMs: 1000, now: clock().now });
    memory.remember("a");
    memory.forget("a");
    expect(memory.has("a")).toBe(false);
  });
});

describe("lookupKnownHost", () => {
  it("ne relit pas la base pour un hôte inconnu revisité dans le délai", async () => {
    const time = clock();
    const memory = createUnknownHosts({ max: 10, ttlMs: 1000, now: time.now });
    const load = vi.fn(async () => null);
    expect(await lookupKnownHost("inconnu", memory, load)).toBeNull();
    expect(await lookupKnownHost("inconnu", memory, load)).toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
    time.advance(1001);
    await lookupKnownHost("inconnu", memory, load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("ne retient jamais un hôte trouvé", async () => {
    const memory = createUnknownHosts({ max: 10, ttlMs: 1000, now: clock().now });
    const site = { id: "s1" };
    expect(await lookupKnownHost("boutique", memory, async () => site)).toBe(site);
    expect(memory.has("boutique")).toBe(false);
  });
});

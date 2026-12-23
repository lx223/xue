import { describe, expect, it } from "vitest";
import type { KeyValueStore } from "../src/core/events/store";
import { deviceOf } from "../src/ui/install/device";
import { pack, putBack, unpack } from "../src/ui/install/move";

const PROFILE = JSON.stringify({ name: "Sam", theme: "space" });

function storeOf(data: Record<string, string>, room = Infinity): KeyValueStore & { data: Record<string, string> } {
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem(k, v) {
      if (v.length > room) throw new Error("full");
      data[k] = v;
    },
    removeItem: (k) => void delete data[k],
  };
}

describe("moving progress to the installed app", () => {
  it("brings everything Pip saved, and nothing from other pages on the same site", () => {
    const ours = { "tutor.profile.v1": PROFILE, "tutor.events.v2": "[1,2]" };
    expect(unpack(pack({ ...ours, "other-app": "secret" }))).toEqual(ours);
  });
  it("refuses anything that isn't copied progress", () => {
    for (const text of ["", "hello", "null", "{}", '{"kind":"pip-progress"}', pack({}), pack({ "tutor.profile.v1": "null" })]) expect(unpack(text), text).toBeUndefined();
    expect(unpack(JSON.stringify({ kind: "pip-progress", saved: { "tutor.profile.v1": PROFILE, "other-app": "x" } }))).toBeUndefined();
  });
  it("puts all of it back or none of it", () => {
    const saved = { "tutor.profile.v1": PROFILE, "tutor.events.v2": "x".repeat(500) };
    const small = storeOf({ "tutor.profile.v1": "before" }, 100);
    expect(putBack(saved, small)).toBe(false);
    expect(small.data).toEqual({ "tutor.profile.v1": "before" });
    const big = storeOf({});
    expect(putBack(saved, big)).toBe(true);
    expect(big.data).toEqual(saved);
  });
});

describe("which steps to show", () => {
  const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
  const safari = "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
  const chrome = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36";
  it.each([
    ["iphone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/150.0 Mobile/15E148 Safari/604.1", 5],
    ["ipad", `${MAC} ${safari}`, 5], // iPads call themselves Macs
    ["mac-safari", `${MAC} ${safari}`, 0],
    ["other", `${MAC} ${chrome}`, 0],
    ["other", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:150.0) Gecko/20100101 Firefox/150.0", 0],
    ["android", `Mozilla/5.0 (Linux; Android 10; K) ${chrome}`, 5],
    ["other", `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome}`, 10],
  ])("%s: %s", (device, userAgent, maxTouchPoints) => {
    expect(deviceOf({ userAgent, maxTouchPoints })).toBe(device);
  });
});

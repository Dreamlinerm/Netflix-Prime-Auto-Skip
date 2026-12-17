import { describe, expect, it } from "vitest";
import {
  detectStore,
  newestTagVersions,
} from "@/pages_streaming/StreamingData";

const userAgents = {
  firefox:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0",
  firefoxAndroid:
    "Mozilla/5.0 (Android 14; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0",
  firefoxIos:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/140.0 Mobile/15E148 Safari/605.1.15",
  chrome:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  chromeAndroid:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",
  edge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0",
  opera:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 OPR/120.0.0.0",
  safari:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
};

describe("detectStore", () => {
  it.each([
    ["firefox", "Firefox"],
    ["firefoxAndroid", "Firefox"],
    ["chromeAndroid", "Firefox"],
    ["chrome", "Chrome"],
    ["opera", "Chrome"],
    ["edge", "Microsoft Edge"],
  ] as const)("%s → %s", (browser, store) => {
    expect(detectStore(userAgents[browser])?.name).toBe(store);
  });

  it.each(["firefoxIos", "safari"] as const)("%s has no store", (browser) => {
    expect(detectStore(userAgents[browser])).toBeUndefined();
  });
});

describe("newestTagVersions", () => {
  const ref = (name: string) => ({ ref: `refs/tags/${name}` });

  it("sorts the versions numerically, newest first", () => {
    const refs = ["android-v1.1.2", "android-v1.10.0", "android-v1.2.0"].map(
      ref,
    );
    expect(newestTagVersions(refs, "android-v")).toEqual([
      "1.10.0",
      "1.2.0",
      "1.1.2",
    ]);
  });

  it("skips tags that are not a version", () => {
    const refs = [ref("android-v1.1.0"), ref("android-vtest"), { sha: "x" }];
    expect(newestTagVersions(refs, "android-v")).toEqual(["1.1.0"]);
  });

  it("rejects an unexpected response", () => {
    expect(() => newestTagVersions({ message: "Not Found" }, "x")).toThrow();
  });
});

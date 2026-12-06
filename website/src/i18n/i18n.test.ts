import { describe, expect, it } from "vitest";
import { resources } from "@/i18n";
import { LANGUAGES, matchLanguage } from "@/i18n/languages";
import en from "@/i18n/locales/en.json";

/** Every key path with the sorted {{placeholders}} its text uses. */
function shape(value: unknown, path = ""): Record<string, string> {
  if (typeof value === "string") {
    const placeholders = [...value.matchAll(/{{(\w+)}}/g)].map(([, n]) => n);
    return { [path]: placeholders.sort().join(",") };
  }
  return Object.assign(
    {},
    ...Object.entries(value as object).map(([key, child]) =>
      shape(child, path ? `${path}.${key}` : key),
    ),
  );
}

describe("translations", () => {
  const english = shape(en);

  it.each(LANGUAGES.map(({ code }) => code))(
    "%s has the same keys and placeholders as English",
    (code) => {
      expect(shape(resources[code].translation)).toEqual(english);
    },
  );
});

describe("matchLanguage", () => {
  it.each([
    [["de-AT"], "de"],
    [["pt-BR"], "pt-BR"],
    [["pt-PT"], "pt"],
    [["pt"], "pt"],
    [["ja-JP"], "ja"],
    [["zh"], "zh-CN"],
    [["zh-Hans-CN"], "zh-CN"],
    [["zh-TW"], "zh-TW"],
    [["zh-HK"], "zh-TW"],
    [["zh-Hant"], "zh-TW"],
    [["sv-SE"], "sv"],
    [["nl", "fr-CA"], "fr"],
    [["en-US", "de"], "en"],
  ])("%j → %s", (preferred, expected) => {
    expect(matchLanguage(preferred)).toBe(expected);
  });

  it("returns nothing for unsupported languages", () => {
    expect(matchLanguage(["nl", "da", "fi"])).toBeUndefined();
  });
});

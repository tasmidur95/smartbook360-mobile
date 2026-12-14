import { describe, expect, it } from "vitest";
import { toBanglaDigits, toEnglishDigits } from "./digits";
import { parseAmount } from "./money";

describe("digit converter", () => {
  it("converts both ways and leaves other characters alone", () => {
    expect(toBanglaDigits("৳1,250.50")).toBe("৳১,২৫০.৫০");
    expect(toEnglishDigits("৳১,২৫০.৫০")).toBe("৳1,250.50");
    expect(toEnglishDigits(toBanglaDigits("0123456789"))).toBe("0123456789");
  });
  it("reads Bangla digits typed into a money field", () => {
    expect(parseAmount("১২৫০")).toBe(1250);
    expect(parseAmount("১,২৫0")).toBe(1250);
  });
});

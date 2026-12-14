import { describe, expect, it } from "vitest";
import { toBanglaDigits, toEnglishDigits } from "./digits";
import { monogram, parseAmount } from "./money";
import { formatBdPhoneForWa } from "./phone";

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

describe("Bangla & phone helpers", () => {
  it("builds monograms for both English and Bangla names", () => {
    expect(monogram("Anker Distribution")).toBe("AD");
    expect(monogram("রহিম মিয়া")).toBe("রমি");
    expect(monogram("রহিম স্টোর")).toBe("রস্টো");
    expect(monogram("মিনিকেট")).toBe("মি");
    expect(monogram("   ")).toBe("•");
  });

  it("normalizes Bangladeshi phone numbers for WhatsApp links", () => {
    expect(formatBdPhoneForWa("01712345678")).toBe("8801712345678");
    expect(formatBdPhoneForWa("+880 1712-345678")).toBe("8801712345678");
    expect(formatBdPhoneForWa("8801712345678")).toBe("8801712345678");
    expect(formatBdPhoneForWa("০১৭১২৩৪৫৬৭৮")).toBe("8801712345678");
    expect(formatBdPhoneForWa("")).toBe("");
  });
});

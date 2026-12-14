import { describe, expect, it } from "vitest";
import { translate } from "@/state/i18n-provider";

describe("payment method words", () => {
  it("has Bangla for cash, card and bKash", () => {
    expect(translate("bn", "mCash")).toBe("নগদ টাকা");
    expect(translate("bn", "mCard")).toBe("কার্ড");
    expect(translate("bn", "mBkash")).toBe("বিকাশ");
  });
});

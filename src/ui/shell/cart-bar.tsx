"use client";

import { localDigits } from "@/core/util/digits";
import { formatMoney } from "@/core/util/money";
import { useCart } from "@/state/cart-provider";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useNav } from "@/state/nav-provider";
import { Icon } from "../common/icon";

/** The floating "review cart" bar on the Sell tab. */
export function CartBar() {
  const { t } = useI18n();
  const { tab } = useNav();
  const { totals } = useCart();
  const layers = useLayers();
  const show = tab === "sell" && totals.qty > 0 && layers.stack.length === 0;
  return (
    <div id="cartbar" className={show ? "on" : ""}>
      <button className="press" onClick={() => layers.open("p-cart")}>
        <span style={{ textAlign: "left" }}>
          <small>{localDigits(totals.qty)} {t("items")}</small>
          <b className="amt">{formatMoney(totals.total)}</b>
        </span>
        <span className="go">
          <span>{t("reviewCart")}</span>
          <Icon name="right" className="sm" />
        </span>
      </button>
    </div>
  );
}

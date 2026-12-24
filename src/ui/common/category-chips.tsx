"use client";

import { useMemo } from "react";
import { categoriesOf } from "@/domain/stock";
import { messages } from "@/i18n/messages";
import { useI18n } from "@/state/i18n-provider";
import { useShop } from "@/state/shop-provider";

export const ALL_CATEGORIES = "all";

export function useCategoryLabel() {
  const { t } = useI18n();
  return (c: string) => (c === ALL_CATEGORIES ? t("all") : messages.en[`cat_${c}`] ? t(`cat_${c}`) : c);
}

/** One button per product category, "All" first, in a row that scrolls sideways. */
export function CategoryChips({ value, onChange }: { value: string; onChange: (category: string) => void }) {
  const { products } = useShop();
  const label = useCategoryLabel();
  const categories = useMemo(() => [ALL_CATEGORIES, ...categoriesOf(products)], [products]);
  return (
    <div className="chips">
      {categories.map((c) => (
        <button key={c} className={`chip ${value === c ? "on" : ""}`} aria-pressed={value === c} onClick={() => onChange(c)}>
          {label(c)}
        </button>
      ))}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { localDigits } from "@/core/util/digits";
import { formatMoney, monogram } from "@/core/util/money";
import { DOC_MODES, addLine, changeLine } from "@/domain/documents";
import type { Product } from "@/domain/types";
import { useDocDraft } from "@/state/doc-draft-provider";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useRemoteSearch } from "@/state/use-remote-search";
import { useMoreProducts } from "@/state/use-more-products";
import { ALL_CATEGORIES, CategoryChips } from "../common/category-chips";
import { Icon } from "../common/icon";
import { Sheet } from "../common/layers";
import { Stepper, Tile } from "../common/primitives";

const defaultPrice = (p: Product, isCost: boolean) => (isCost && p.cost > 0 ? p.cost : p.price);

/** Choose the products for a purchase or purchase order. */
export function PickSheet() {
  const { t } = useI18n();
  const { draft, update } = useDocDraft();
  const layers = useLayers();
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const open = layers.isOpen("s-pick");
  useRemoteSearch(term, "items");
  useEffect(() => {
    if (!open) return;
    setTerm("");
    setCategory(ALL_CATEGORIES);
  }, [open]);

  const isCost = draft ? DOC_MODES[draft.mode].isCost : true;
  const { visible, hasMore, loading, loadMore } = useMoreProducts(term, category === ALL_CATEGORIES ? null : category, open);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [term, category, open]);
  if (!draft) return <Sheet id="s-pick" title="">{null}</Sheet>;
  const count = draft.lines.reduce((s, l) => s + l.qty, 0);

  const add = (p: Product) => update((d) => addLine(d, { variantId: p.id, name: p.name, price: defaultPrice(p, isCost), taxProfileId: p.taxProfileId }));
  const step = (id: string, delta: number) => update((d) => changeLine(d, d.lines.findIndex((l) => l.variantId === id), delta).draft);

  return (
    <Sheet
      id="s-pick"
      title={t("pickTitle")}
      subtitle={t(isCost ? "unitCost" : "unitPrice")}
      bodyRef={body}
      pinned={
        <>
          <div className="search">
            <Icon name="search" />
            <input className="input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder={t("search")} autoComplete="off" />
          </div>
          <div style={{ marginTop: 10 }}>
            <CategoryChips value={category} onChange={setCategory} />
          </div>
        </>
      }
      footer={<button className="btn primary block" onClick={layers.back}>{t("pickDone")} · {localDigits(count)}</button>}
    >
      <div className="card list">
        {visible.map((p) => {
          const line = draft.lines.find((l) => l.variantId === p.id);
          return (
            <div key={p.id} className="press" role="button" onClick={() => add(p)}>
              <Tile>{monogram(p.brand)}</Tile>
              <span className="grow">
                <span className="t" style={{ display: "block" }}>{p.name}</span>
                <span className="s" style={{ display: "block" }}>{p.sku}{p.stock === null ? "" : ` · ${localDigits(p.stock)} ${t("pcs")}`} · {formatMoney(defaultPrice(p, isCost))}</span>
              </span>
              {line ? <Stepper value={line.qty} onMinus={() => step(p.id, -1)} onPlus={() => step(p.id, 1)} /> : <span style={{ width: 36, height: 36, borderRadius: 12, background: "var(--brand)", color: "#fff", display: "grid", placeItems: "center" }}><Icon name="plus" className="sm" /></span>}
            </div>
          );
        })}
        {visible.length === 0 && <div className="empty"><b>{t("noProducts")}</b></div>}
      </div>
      {hasMore && <button className="btn ghost block" style={{ marginTop: 12 }} disabled={loading} onClick={() => void loadMore()}>{t(loading ? "loadingMore" : "loadMore")}</button>}
    </Sheet>
  );
}

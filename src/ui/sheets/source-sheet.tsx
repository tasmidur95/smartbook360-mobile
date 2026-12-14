"use client";

import { useEffect, useState } from "react";
import { errorMessage } from "@/core/http/api-error";
import { formatDate, parseDay } from "@/core/util/dates";
import { formatMoney } from "@/core/util/money";
import { DOC_MODES } from "@/domain/documents";
import type { ReturnGateway } from "@/data/ports";
import { useDocDraft } from "@/state/doc-draft-provider";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useServices } from "@/state/services-context";
import { Icon } from "../common/icon";
import { Sheet } from "../common/layers";
import { Skeleton, Tile } from "../common/primitives";

type Listing = Awaited<ReturnType<ReturnGateway["sources"]>>;

/** Choose the posted sale or purchase a return is made against. */
export function SourceSheet() {
  const { t } = useI18n();
  const { returnSources } = useServices();
  const { draft, update } = useDocDraft();
  const layers = useLayers();
  const open = layers.isOpen("s-src");
  const mode = draft?.mode === "preturn" ? "preturn" : "sreturn";
  const [list, setList] = useState<Listing | null>(null);
  const [error, setError] = useState("");
  const supplier = mode === "preturn";

  useEffect(() => {
    if (!open || !draft || !DOC_MODES[draft.mode].isReturn) return;
    setList(null);
    setError("");
    let live = true;
    returnSources[mode].sources().then((l) => live && setList(l)).catch((e) => live && setError(errorMessage(e)));
    return () => {
      live = false;
    };
  }, [open, mode, draft, returnSources]);

  const choose = async (id: string) => {
    try {
      const source = await returnSources[mode].source(id);
      update((d) => ({ ...d, source, lines: source.lines.map((l) => ({ variantId: l.variantId, lineId: l.lineId, name: l.name, price: l.unitPrice, max: l.max, qty: Math.min(1, l.max) })) }));
      layers.unwind(1);
    } catch (e) {
      layers.toast(errorMessage(e));
    }
  };

  return (
    <Sheet id="s-src" title={t(supplier ? "pickPurchase" : "pickSale")}>
      <div className="card list">
        {!list && !error && <Skeleton rows={1} />}
        {error && <div className="empty"><b>{error}</b></div>}
        {list?.map((s) => (
          <button key={s.id} className="press" onClick={() => void choose(s.id)}>
            <Tile><Icon name={supplier ? "bag" : "receipt"} /></Tile>
            <span className="grow">
              <span className="t" style={{ display: "block" }}>{s.number} · {s.party}</span>
              <span className="s" style={{ display: "block" }}>{formatDate(parseDay(s.date))}</span>
            </span>
            <b className="amt">{formatMoney(s.total)}</b>
          </button>
        ))}
        {list?.length === 0 && <div className="empty"><b>{t("noSrc")}</b>{t("noSrcHint")}</div>}
      </div>
    </Sheet>
  );
}

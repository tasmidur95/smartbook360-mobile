"use client";

import { addDays, formatDate } from "@/core/util/dates";
import { errorMessage } from "@/core/http/api-error";
import { localDigits } from "@/core/util/digits";
import { formatMoney, groupDigits, monogram, parseAmount } from "@/core/util/money";
import { ADJUST, CREDIT, DOC_MODES, changeLine, docPaidNow, docTax, docTotal, isDocValid, setLinePrice } from "@/domain/documents";
import { referenceMissing } from "@/domain/payment";
import type { PartyPickerPayload } from "@/state/party-picker";
import { useDocDraft } from "@/state/doc-draft-provider";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useServices } from "@/state/services-context";
import { useShop } from "@/state/shop-provider";
import { AmountInput } from "../common/amount-input";
import { useMethodLabel } from "../common/format-hooks";
import { Icon } from "../common/icon";
import { Page } from "../common/layers";
import { Chips, Seg, Stepper, Tile } from "../common/primitives";
import { TxnRefField } from "../common/txn-ref-field";
import { useBusy } from "../common/use-busy";
import { useReceipts } from "@/state/use-receipts";

/** Builds a purchase, purchase order, sales return or purchase return, then saves it through the saver for its mode. */
export function DocPage() {
  const { t } = useI18n();
  const methodLabel = useMethodLabel();
  const { documents } = useServices();
  const shop = useShop();
  const { draft, update } = useDocDraft();
  const layers = useLayers();
  const { show } = useReceipts();
  const { busy, run } = useBusy();

  if (!draft) return <Page id="p-doc" title="">{null}</Page>;
  const cfg = DOC_MODES[draft.mode];
  const tax = docTax(draft, shop.tax);
  const total = docTotal(draft, shop.tax);
  const paidNow = docPaidNow(draft, shop.tax);
  const method = shop.methods.find((m) => m.id === draft.method);
  // Money moves now for a refund, or for a purchase with something paid; a purchase order pays nothing.
  const paysNow = cfg.isReturn || (draft.mode === "purchase" && paidNow > 0);
  const valid = isDocValid(draft) && !(paysNow && referenceMissing(method, draft.reference));
  const refField = paysNow && <TxnRefField method={method} value={draft.reference} onChange={(v) => update((d) => ({ ...d, reference: v }))} />;
  const payOptions = shop.methods.map((m) => [m.id, methodLabel(m.name, m.kind)] as const);
  const supplier = cfg.party === "supplier";
  const canAdd = !cfg.isReturn && !draft.orderId;
  const itemCount = draft.lines.reduce((s, l) => s + l.qty, 0);

  const change = (i: number, delta: number) => {
    const r = changeLine(draft, i, delta);
    if (r.limit !== undefined) layers.toast(t("maxN", { n: r.limit }));
    else update(() => r.draft);
  };

  const save = () =>
    run(async () => {
      try {
        const outcome = await documents[draft.mode].save(draft, { methods: shop.methods });
        const hadOrders = layers.isOpen("p-po");
        void shop.refresh(outcome.refresh);
        shop.refreshMoney();
        layers.unwind(1, () => {
          if (outcome.receipt) show(outcome.receipt);
          else if (draft.mode === "po" && !hadOrders) layers.open("p-po");
          layers.toast(t(outcome.messageKey));
        });
      } catch (e) {
        layers.toast(errorMessage(e));
      }
    });

  const balance = total - paidNow;
  const source = draft.source;
  const adjustOk = source ? source.amountDue > 0 && total <= source.amountDue : false;
  const reasons = draft.mode === "sreturn" ? ["rsDefect", "rsWrong", "rsMind"] : ["rsDamaged", "rsWrong", "rsExcess"];

  return (
    <Page
      id="p-doc"
      title={t(cfg.titleKey)}
      footer={<div className="page-f"><button className={`btn primary block ${busy ? "busy" : ""}`} disabled={!valid} onClick={save}>{t(cfg.saveKey)} · {formatMoney(total)}</button></div>}
    >
      {cfg.isReturn ? (
        <button className="card press" style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }} onClick={() => layers.open("s-src")}>
          <Tile tone={source ? "" : "amber"}><Icon name={supplier ? "bag" : "receipt"} /></Tile>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="muted" style={{ fontSize: 12, display: "block" }}>{t(supplier ? "srcPurchase" : "srcSale")}</span>
            <b>{source ? `${source.number} · ${source.party}` : <span className="faint">{t(supplier ? "pickPurchase" : "pickSale")}</span>}</b>
            {source && <span className="muted" style={{ fontSize: 12, display: "block" }}>{formatMoney(source.total)}{source.amountDue > 0 ? ` · ${t("due")}: ${formatMoney(source.amountDue)}` : ""}</span>}
          </span>
          <Icon name="right" className="sm faint" />
        </button>
      ) : (
        <button className="card press" style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }} onClick={() => layers.open("s-cust", { kind: "supplier", allowWalkIn: false, selectedId: draft.party?.id, onPick: (p) => update((d) => ({ ...d, party: p })) } satisfies PartyPickerPayload)}>
          <Tile tone={draft.party && draft.party.due > 0 ? "amber" : ""}><Icon name="truck" /></Tile>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="muted" style={{ fontSize: 12, display: "block" }}>{t("supplierL")}</span>
            <b>{draft.party ? draft.party.name : <span className="faint">{t("selectSupplier")}</span>}</b>
            {draft.party && draft.party.due > 0 && <span className="muted" style={{ fontSize: 12, display: "block" }}>{t("payableL")}: {formatMoney(draft.party.due)}</span>}
          </span>
          <Icon name="right" className="sm faint" />
        </button>
      )}

      <div>
        <div className="sec-h">
          <h2>{t("items")} · {localDigits(itemCount)}</h2>
          {canAdd && <button className="link" onClick={() => layers.open("s-pick")}>+ {t("addItems")}</button>}
        </div>
        {draft.lines.length === 0 ? (
          !cfg.isReturn && (
            <button className="card press empty" style={{ width: "100%" }} onClick={() => layers.open("s-pick")}>
              <Tile><Icon name="plus" /></Tile>
              <b>{t("noItems")}</b>
              {t("noItemsHint")}
            </button>
          )
        ) : (
          <div className="card list">
            {draft.lines.map((l, i) => (
              <div key={`${l.variantId}-${i}`} className="dl">
                <div className="top">
                  <Tile>{monogram(l.name)}</Tile>
                  <span className="grow">
                    <span className="t" style={{ display: "block" }}>{l.name}</span>
                    <span className="s" style={{ display: "block" }}>{cfg.isReturn ? t("maxN", { n: l.max ?? 0 }) : ""}</span>
                  </span>
                  {/* An ordered bill is made from the order as it was placed, so its quantities can't be changed here. */}
                  {draft.orderId ? <b className="amt">× {localDigits(l.qty)}</b> : <Stepper value={l.qty} onMinus={() => change(i, -1)} onPlus={() => change(i, 1)} />}
                </div>
                <div className="bot">
                  <label>
                    {t(cfg.isCost ? "unitCost" : "unitPrice")}
                    <input className="input amt mini" inputMode="numeric" disabled={cfg.isReturn || !!draft.orderId} value={groupDigits(l.price)} placeholder={localDigits(0)} onChange={(e) => update((d) => setLinePrice(d, i, parseAmount(e.target.value) || 0))} />
                  </label>
                  <b className="amt">{formatMoney(l.price * l.qty)}</b>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {draft.mode === "purchase" && (
        <div className="card pocard">
          <div>
            <div className="sec-lbl">{t("payVia")}</div>
            <Seg small options={[...payOptions, [CREDIT, t("credit")] as const]} value={draft.method} onChange={(k) => update((d) => ({ ...d, method: k, paid: null, reference: "" }))} />
          </div>
          {draft.method !== CREDIT && (
            <label className="field"><span>{t("paidNow")}</span><AmountInput big={false} value={draft.paid ?? total} onChange={(n) => update((d) => ({ ...d, paid: n }))} /></label>
          )}
          {refField}
          <div className="kv" style={{ padding: 0 }}><span>{t("balancePay")}</span><b className="amt" style={{ color: balance > 0 ? "var(--amber)" : "var(--ink)" }}>{formatMoney(balance)}</b></div>
        </div>
      )}

      {draft.mode === "po" && (
        <div className="card pocard">
          <div>
            <div className="sec-lbl">{t("eta")}</div>
            <div className="chips">
              {([[1, "d1"], [3, "d3"], [7, "d7"]] as const).map(([d, l]) => (
                <button key={d} className={`chip ${draft.etaDays === d ? "on" : ""}`} onClick={() => update((x) => ({ ...x, etaDays: d }))}>{t(l)} <b>{formatDate(addDays(d))}</b></button>
              ))}
            </div>
          </div>
          <label className="field"><span>{t("note")}</span><input className="input" value={draft.note} onChange={(e) => update((d) => ({ ...d, note: e.target.value }))} /></label>
        </div>
      )}

      {cfg.isReturn && (
        <div className="card pocard">
          <div>
            <div className="sec-lbl">{t("reasonL")}</div>
            <Chips options={reasons.map((k) => [k, t(k)] as const)} value={draft.reason} onChange={(k) => update((d) => ({ ...d, reason: k }))} />
          </div>
          {draft.mode === "sreturn" && (
            <div>
              <div className="sec-lbl">{t("restock")}</div>
              <Chips options={[["1", t("restock")], ["0", t("noRestock")]] as const} value={draft.restock ? "1" : "0"} onChange={(v) => update((d) => ({ ...d, restock: v === "1" }))} />
            </div>
          )}
          <div>
            <div className="sec-lbl">{t("refundVia")}</div>
            <Seg small options={[...payOptions, [ADJUST, t(draft.mode === "sreturn" ? "adjustDue" : "adjustPay")] as const]} value={draft.method} onChange={(k) => update((d) => ({ ...d, method: k, reference: "" }))} />
            <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
              {draft.method === ADJUST && source ? (adjustOk ? `${t("adjHint")} · ${formatMoney(source.amountDue)} → ${formatMoney(source.amountDue - total)}` : <span className="warn-t">{t("adjOver")} ({formatMoney(source.amountDue)})</span>) : ""}
            </div>
          </div>
          {refField}
        </div>
      )}

      <div className="card" style={{ padding: "14px 16px" }}>
        {tax > 0 && (
          <>
            <div className="kv"><span>{t("subtotal")}</span><span className="amt">{formatMoney(total - tax)}</span></div>
            <div className="kv"><span>{t("vat")}</span><span className="amt">{formatMoney(tax)}</span></div>
          </>
        )}
        <div className="kv total" style={{ margin: 0, border: 0, padding: 0 }}><span>{t("total")}</span><span className="amt">{formatMoney(total)}</span></div>
      </div>
    </Page>
  );
}

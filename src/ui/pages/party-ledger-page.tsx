"use client";

import type { ReactNode } from "react";
import { Permission } from "@/core/auth/session";
import { localDigits } from "@/core/util/digits";
import { formatMoney, monogram, sum } from "@/core/util/money";
import { formatBdPhoneForWa } from "@/core/util/phone";
import type { Party } from "@/domain/types";
import { isWalkIn } from "@/domain/types";
import { useI18n } from "@/state/i18n-provider";
import { useLayers, type LayerId } from "@/state/layers-provider";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { useDocActions } from "@/state/use-doc-actions";
import type { PartyPickerPayload } from "@/state/party-picker";
import { Icon } from "../common/icon";
import { IconButton, Page } from "../common/layers";
import { Empty, Pill, SectionHead, Tile } from "../common/primitives";

interface LedgerProps {
  id: LayerId;
  kind: "customer" | "supplier";
  parties: Party[];
  titleKey: string;
  totalKey: string;
  countKey: string;
  emptyKey: string;
  emptyHintKey: string;
  settledKey: string;
  actionKey: string;
  /** Extra buttons on a row (reminder, new purchase…). */
  rowExtra?: (p: Party, settled: boolean) => ReactNode;
}

/** The list of who owes the shop (customers) or whom the shop owes (suppliers), with the payment action. One layout for both. */
function PartyLedgerPage(props: LedgerProps) {
  const { t } = useI18n();
  const layers = useLayers();
  const { can } = useSession();
  const canSettle = can(props.kind === "customer" ? Permission.PaymentsReceive : Permission.PaymentsPay);
  const owing = props.parties.filter((p) => !isWalkIn(p) && p.due > 0).sort((a, b) => b.due - a.due);
  const settled = props.parties.filter((p) => !isWalkIn(p) && p.due === 0).slice(0, 40);
  const add = () => layers.open("s-cust", { kind: props.kind, allowWalkIn: false, manageOnly: true } satisfies PartyPickerPayload);

  return (
    <Page id={props.id} title={t(props.titleKey)} right={<span style={{ display: "flex" }}><IconButton icon="clock" label="Calendar" onClick={() => layers.open("p-sched")} /><IconButton icon="plus" label="Add" onClick={add} /></span>}>
      <section className="hm-card">
        <div className="hm-head">
          <h2>{t(props.totalKey)}</h2>
          <small>{localDigits(owing.length)} {t(props.countKey)}</small>
        </div>
        <b className="amt" style={{ fontSize: 30, fontWeight: 700, color: props.kind === "supplier" ? "var(--rose)" : "var(--brand-ink)" }}>{formatMoney(sum(owing, (p) => p.due))}</b>
        <button className="hm-mini" onClick={() => layers.open("p-sched")}>
          <Icon name="clock" className="sm" />
          <span>{t("schedT")}</span>
        </button>
      </section>
      {owing.length ? (
        <div className="card list">
          {owing.map((p) => (
            <div key={p.id}>
              <Tile tone="amber">{monogram(p.name)}</Tile>
              <span className="grow">
                <span className="t" style={{ display: "block" }}>{p.name}</span>
                <span className="s" style={{ display: "block" }}>{p.phone || "—"}</span>
              </span>
              <b className="amt">{formatMoney(p.due)}</b>
              {props.rowExtra?.(p, false)}
              {canSettle && <button className="btn sm dark" onClick={() => layers.open("s-collect", { kind: props.kind, partyId: p.id })}>{t(props.actionKey)}</button>}
            </div>
          ))}
        </div>
      ) : (
        <div className="card"><Empty icon="check" tone="green" title={t(props.emptyKey)} hint={t(props.emptyHintKey)} /></div>
      )}
      {settled.length > 0 && (
        <div>
          <SectionHead title={t(props.settledKey)} />
          <div className="card list">
            {settled.map((p) => (
              <div key={p.id}>
                <Tile>{monogram(p.name)}</Tile>
                <span className="grow">
                  <span className="t" style={{ display: "block" }}>{p.name}</span>
                  <span className="s" style={{ display: "block" }}>{p.phone || "—"}</span>
                </span>
                {props.rowExtra?.(p, true) ?? <Pill tone="green"><Icon name="check" className="sm" /></Pill>}
              </div>
            ))}
          </div>
        </div>
      )}
    </Page>
  );
}

export function DuesPage() {
  const { t } = useI18n();
  const { customers } = useShop();
  const { me } = useSession();
  const shop = me?.tenant.name ?? "";
  const remind = (p: Party) => {
    const msg = t("waRemind", { n: p.name, a: formatMoney(p.due), shop });
    window.open(`https://wa.me/${formatBdPhoneForWa(p.phone)}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  };
  return (
    <PartyLedgerPage
      id="p-dues"
      kind="customer"
      parties={customers}
      titleKey="dueBook"
      totalKey="outstanding"
      countKey="dueFrom"
      emptyKey="noDues"
      emptyHintKey="noDuesHint"
      settledKey="settled"
      actionKey="collect"
      rowExtra={(p, settledRow) => (settledRow ? null : <button className="ibtn" onClick={() => remind(p)} aria-label={t("remind")}><Icon name="share" className="sm" /></button>)}
    />
  );
}

export function SuppliersPage() {
  const { t } = useI18n();
  const { suppliers } = useShop();
  const { openDoc, canDoc } = useDocActions();
  return (
    <PartyLedgerPage
      id="p-sup"
      kind="supplier"
      parties={suppliers}
      titleKey="suppliersT"
      totalKey="totalPayable"
      countKey="toPay"
      emptyKey="noPayables"
      emptyHintKey="noPayHint"
      settledKey="settledL"
      actionKey="pay"
      rowExtra={(p, settledRow) => (settledRow && canDoc("purchase") ? <button className="btn sm ghost" onClick={() => openDoc("purchase", { party: p })}>{t("newPurchase")}</button> : null)}
    />
  );
}

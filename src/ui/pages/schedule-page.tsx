"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Permission } from "@/core/auth/session";
import { errorMessage } from "@/core/http/api-error";
import { isoOf, parseDay, todayIso, formatDate } from "@/core/util/dates";
import { localDigits } from "@/core/util/digits";
import { formatMoney, sum } from "@/core/util/money";
import type { DueDoc } from "@/domain/types";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useServices } from "@/state/services-context";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { Icon } from "../common/icon";
import { IconButton, Page } from "../common/layers";
import { Empty, Pill, SectionHead, Seg, Tile } from "../common/primitives";

type Filter = "all" | "customer" | "supplier";

const pad = (n: number) => String(n).padStart(2, "0");
const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** Calendar of when customers owe the shop and when the shop owes suppliers, with Collect / Pay on each line. */
export function SchedulePage() {
  const { t, lang } = useI18n();
  const { dueSchedule } = useServices();
  const { customers, suppliers } = useShop();
  const layers = useLayers();
  const { toast } = layers;
  const { can } = useSession();
  const open = layers.isOpen("p-sched");
  const [docs, setDocs] = useState<DueDoc[]>([]);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = useState(todayIso);
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(() => void dueSchedule.list().then(setDocs).catch((e) => toast(errorMessage(e))), [dueSchedule, toast]);
  // Reload on open, and whenever a payment changes the party totals.
  useEffect(() => {
    if (open) load();
  }, [open, load, customers, suppliers]);

  const today = todayIso();
  const visible = useMemo(() => docs.filter((d) => filter === "all" || d.kind === filter), [docs, filter]);
  const byDay = useMemo(() => {
    const map = new Map<string, DueDoc[]>();
    for (const d of visible) map.set(d.dueDate, [...(map.get(d.dueDate) ?? []), d]);
    return map;
  }, [visible]);

  const inMonth = visible.filter((d) => d.dueDate.startsWith(monthKey(month)));
  const collect = sum(inMonth.filter((d) => d.kind === "customer"), (d) => d.open);
  const pay = sum(inMonth.filter((d) => d.kind === "supplier"), (d) => d.open);

  const first = month.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)] as (number | null)[];
  const locale = lang === "bn" ? "bn-BD" : "en-US";
  const dow = Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 1 + i).toLocaleDateString(locale, { weekday: "narrow" }));
  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));

  const overdue = visible.filter((d) => d.dueDate < today);
  const day = selected ? (byDay.get(selected) ?? []) : [];

  const row = (d: DueDoc) => (
    <div key={`${d.kind}-${d.partyId}-${d.number}-${d.dueDate}`}>
      <Tile tone={d.kind === "customer" ? "green" : "blue"}>
        <Icon name={d.kind === "customer" ? "in" : "out"} />
      </Tile>
      <span className="grow">
        <span className="t" style={{ display: "block" }}>{d.partyName}</span>
        <span className="s" style={{ display: "block" }}>
          {d.number || t("billNo")} · {d.dueDate < today ? <span className="warn-t">{t("daysLate", { n: d.daysOverdue })}</span> : d.dueDate === today ? t("dueToday") : formatDate(parseDay(d.dueDate))}
        </span>
      </span>
      <b className="amt">{formatMoney(d.open)}</b>
      {can(d.kind === "customer" ? Permission.PaymentsReceive : Permission.PaymentsPay) && <button className="btn sm dark" onClick={() => layers.open("s-collect", { kind: d.kind, partyId: d.partyId })}>{t(d.kind === "customer" ? "collect" : "pay")}</button>}
    </div>
  );

  return (
    <Page id="p-sched" title={t("schedT")}>
      <Seg small options={[["all", t("schedAll")], ["customer", t("customerLbl")], ["supplier", t("supplierL")]] as const} value={filter} onChange={setFilter} />
      <div className="card" style={{ padding: 14, display: "flex", justifyContent: "space-around" }}>
        <div style={{ textAlign: "center" }}>
          <div className="muted" style={{ fontSize: 12 }}>{t("toCollectL")}</div>
          <b className="amt" style={{ color: "var(--brand)" }}>{formatMoney(collect)}</b>
        </div>
        <div style={{ textAlign: "center" }}>
          <div className="muted" style={{ fontSize: 12 }}>{t("toPayL")}</div>
          <b className="amt" style={{ color: "var(--blue)" }}>{formatMoney(pay)}</b>
        </div>
      </div>

      <div className="card" style={{ padding: 14 }}>
        <div className="cal-head">
          <IconButton icon="left" label="Previous month" onClick={() => shift(-1)} />
          <b>{month.toLocaleDateString(locale, { month: "long", year: "numeric" })}</b>
          <IconButton icon="right" label="Next month" onClick={() => shift(1)} />
        </div>
        <div className="cal-grid">
          {dow.map((w, i) => <span key={i} className="cal-dow">{w}</span>)}
          {cells.map((n, i) => {
            if (n === null) return <span key={i} className="cal-day off" />;
            const iso = isoOf(new Date(month.getFullYear(), month.getMonth(), n));
            const items = byDay.get(iso) ?? [];
            const late = iso < today && items.length > 0;
            return (
              <button key={i} className={`cal-day ${iso === today ? "today" : ""} ${iso === selected ? "sel" : ""}`} onClick={() => setSelected(iso)}>
                {localDigits(n)}
                <span className="cal-dots">
                  {items.some((d) => d.kind === "customer") && <i className={late ? "late" : ""} />}
                  {items.some((d) => d.kind === "supplier") && <i className={`sup ${late ? "late" : ""}`} />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <SectionHead title={parseDay(selected).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "short" })} action={day.length ? <Pill tone="gray">{formatMoney(sum(day, (d) => d.open))}</Pill> : undefined} />
        {day.length ? <div className="card list">{day.map(row)}</div> : <div className="card"><Empty icon="clock" title={t("schedNone")} hint={t("schedNoneHint")} /></div>}
      </div>

      {overdue.length > 0 && (
        <div>
          <SectionHead title={`${t("overdueL")} · ${localDigits(overdue.length)}`} />
          <div className="card list">{overdue.map(row)}</div>
        </div>
      )}
    </Page>
  );
}

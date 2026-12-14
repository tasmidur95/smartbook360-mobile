"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatTime } from "@/core/util/dates";
import type { TxRecord } from "@/domain/types";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useNav } from "@/state/nav-provider";
import { useServices } from "@/state/services-context";
import { useReceipts } from "@/state/use-receipts";
import { Empty, SectionHead } from "../common/primitives";
import { TxRow } from "../common/tx-row";

const POLL_MS = 15_000;
const FRESH_MS = 6_000;
const MAX_ROWS = 6;

const keyOf = (r: TxRecord) => `${r.type}-${r.id ?? r.ref}`;

/**
 * Live transactions: while the Home tab is in front the feed re-reads the API every few seconds and whenever you come back to it. Entries
 * that were not there before slide in on top, highlighted; tapping one opens its receipt; tap "Live" to refresh at once.
 */
export function LiveActivity() {
  const { t } = useI18n();
  const { reports } = useServices();
  const layers = useLayers();
  const { tab } = useNav();
  const { openTx } = useReceipts();
  const [rows, setRows] = useState<TxRecord[]>([]);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [spinning, setSpinning] = useState(false);
  const known = useRef<Set<string> | null>(null);
  const active = tab === "home" && layers.stack.length === 0;

  const refresh = useCallback(async () => {
    setSpinning(true);
    try {
      const latest = await reports.live();
      const seen = known.current;
      const added = seen ? latest.filter((r) => !seen.has(keyOf(r))) : [];
      known.current = new Set([...(seen ?? []), ...latest.map(keyOf)]);
      // New arrivals go on top; everything else keeps the order the API gave.
      setRows(() => {
        if (!seen) return latest.slice(0, MAX_ROWS);
        const addedKeys = new Set(added.map(keyOf));
        return [...added, ...latest.filter((r) => !addedKeys.has(keyOf(r)))].slice(0, MAX_ROWS);
      });
      if (added.length) {
        const keys = added.map(keyOf);
        setFresh((f) => new Set([...f, ...keys]));
        setTimeout(() => setFresh((f) => new Set([...f].filter((k) => !keys.includes(k)))), FRESH_MS);
      }
      setUpdatedAt(new Date());
    } catch {
      // The feed keeps what it has; the next tick retries.
    } finally {
      setSpinning(false);
    }
  }, [reports]);

  // Refresh when Home comes to the front (e.g. after closing a receipt), then on a timer while it stays there.
  useEffect(() => {
    if (!active) return;
    void refresh();
    const tick = () => {
      if (!document.hidden) void refresh();
    };
    const id = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [active, refresh]);

  return (
    <section>
      <SectionHead
        title={
          <span className="row" style={{ gap: 8 }}>
            {t("hRecent")}
            <button className={`live-pill ${spinning ? "spin" : ""}`} onClick={() => void refresh()} aria-label={t("liveHint")} title={t("liveHint")}>
              <i className="live-dot" />
              {t("live")}
              {updatedAt && <span className="num">{formatTime(updatedAt)}</span>}
            </button>
          </span>
        }
        action={<button className="link" onClick={() => layers.open("p-report")}>{t("seeAll")}</button>}
      />
      <div className="card list">
        {rows.length ? rows.map((x) => <TxRow key={keyOf(x)} tx={x} onOpen={openTx} fresh={fresh.has(keyOf(x))} />) : <Empty title={t("noActivity")} />}
      </div>
    </section>
  );
}

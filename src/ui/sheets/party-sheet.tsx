"use client";

import { useEffect, useState } from "react";
import { Permission } from "@/core/auth/session";
import { errorMessage } from "@/core/http/api-error";
import { toEnglishDigits } from "@/core/util/digits";
import { formatMoney, monogram } from "@/core/util/money";
import type { Party } from "@/domain/types";
import { WALK_IN } from "@/domain/types";
import type { PartyPickerPayload } from "@/state/party-picker";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useServices } from "@/state/services-context";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { Icon } from "../common/icon";
import { Sheet } from "../common/layers";
import { Tile } from "../common/primitives";
import { useBusy } from "../common/use-busy";

/** Choose a customer or supplier, or add a new one. */
export function PartySheet() {
  const { t } = useI18n();
  const services = useServices();
  const { can } = useSession();
  const { customers, suppliers, addParty } = useShop();
  const layers = useLayers();
  const { busy, run } = useBusy();
  const payload = layers.payload<PartyPickerPayload>("s-cust");
  const open = layers.isOpen("s-cust");
  const supplier = payload?.kind === "supplier";
  const [filter, setFilter] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (open) {
      setFilter("");
      setName("");
      setPhone("");
    }
  }, [open]);

  const all = supplier ? suppliers : customers.filter((c) => payload?.allowWalkIn || c.id !== WALK_IN.id);
  const q = toEnglishDigits(filter.trim().toLowerCase());
  const list = all.filter((p) => !q || p.name.toLowerCase().includes(q) || p.phone.includes(q)).slice(0, 80);

  const pick = (p: Party) => {
    if (payload?.manageOnly) return;
    layers.unwind(1, () => payload?.onPick?.(p));
  };

  const add = () => {
    const n = name.trim();
    if (!n) return;
    void run(async () => {
      try {
        const created = await (supplier ? services.suppliers : services.customers).create(n, toEnglishDigits(phone).replace(/[^\d+]/g, "") || null);
        addParty(supplier ? "supplier" : "customer", created);
        layers.unwind(1, () => {
          payload?.onPick?.(created);
          layers.toast(t(supplier ? "tSup" : "tCust"));
        });
      } catch (e) {
        layers.toast(errorMessage(e));
      }
    });
  };

  return (
    <Sheet id="s-cust" title={t(supplier ? "selectSupplier" : "selectCust")}>
      {all.length > 8 && (
        <div className="search">
          <Icon name="search" />
          <input className="input" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("search")} autoComplete="off" />
        </div>
      )}
      <div className="card list">
        {list.map((p) => (
          <button key={p.id} className="press" onClick={() => pick(p)}>
            <Tile tone={p.id === WALK_IN.id ? "green" : ""}>{p.id === WALK_IN.id ? <Icon name="user" /> : monogram(p.name)}</Tile>
            <span className="grow">
              <span className="t" style={{ display: "block" }}>{p.id === WALK_IN.id ? t("walkIn") : p.name}</span>
              <span className="s" style={{ display: "block" }}>{p.phone || "—"}</span>
            </span>
            {p.due > 0 ? <span className="pill amber amt">{formatMoney(p.due)}</span> : payload?.selectedId === p.id ? <Icon name="check" className="sm" /> : null}
          </button>
        ))}
      </div>
      {can(supplier ? Permission.SuppliersManage : Permission.CustomersManage) && <div className="card" style={{ padding: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>{t(supplier ? "newSupplier" : "newCust")}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("name")} />
          <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder={t("phone")} />
        </div>
        <button className={`btn soft block ${busy ? "busy" : ""}`} style={{ marginTop: 10 }} disabled={!name.trim()} onClick={add}>
          <Icon name="plus" className="sm" />
          <span>{t(supplier ? "addSupplier" : "add")}</span>
        </button>
      </div>}
    </Sheet>
  );
}

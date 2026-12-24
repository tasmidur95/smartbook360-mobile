"use client";

import { useCallback } from "react";
import { DOC_MODES, type DocDraft, type DocMode } from "@/domain/documents";
import { Permission } from "@/core/auth/session";
import { useDocDraft } from "./doc-draft-provider";
import { useI18n } from "./i18n-provider";
import { useLayers } from "./layers-provider";
import { useSession } from "./session-provider";
import { useShop } from "./shop-provider";

/** Opens the purchase / order / return builder. Returns open straight onto choosing the document to return against. */
const NEEDS: Record<DocMode, string> = { purchase: Permission.PurchasesCreate, po: Permission.PurchasesCreate, sreturn: Permission.SalesReturn, preturn: Permission.PurchasesReturn };

export function useDocActions() {
  const { t } = useI18n();
  const { can } = useSession();
  const { methods } = useShop();
  const { start } = useDocDraft();
  const layers = useLayers();
  const cash = methods.find((m) => m.kind === "cash") ?? methods[0];

  const openDoc = useCallback(
    (mode: DocMode, init?: Partial<DocDraft>) => {
      if (!can(NEEDS[mode])) return layers.toast(t("needPerm"));
      if (!methods.length) return layers.toast(t("noMethods"));
      start(mode, cash, init);
      layers.open("p-doc");
      if (DOC_MODES[mode].isReturn) layers.open("s-src");
    },
    [can, t, methods.length, start, cash, layers],
  );
  const canDoc = useCallback((mode: DocMode) => can(NEEDS[mode]), [can]);
  return { openDoc, canDoc };
}

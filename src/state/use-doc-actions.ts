"use client";

import { useCallback } from "react";
import { DOC_MODES, type DocDraft, type DocMode } from "@/domain/documents";
import { useDocDraft } from "./doc-draft-provider";
import { useLayers } from "./layers-provider";
import { useShop } from "./shop-provider";

/** Opens the purchase / order / return builder. Returns open straight onto choosing the document to return against. */
export function useDocActions() {
  const { methods } = useShop();
  const { start } = useDocDraft();
  const layers = useLayers();
  const cash = methods.find((m) => m.kind === "cash") ?? methods[0];

  const openDoc = useCallback(
    (mode: DocMode, init?: Partial<DocDraft>) => {
      if (!methods.length) return layers.toast("—");
      start(mode, cash, init);
      layers.open("p-doc");
      if (DOC_MODES[mode].isReturn) layers.open("s-src");
    },
    [methods.length, start, cash, layers],
  );
  return { openDoc };
}

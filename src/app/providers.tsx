"use client";

import { useRef, type ReactNode } from "react";
import { CartProvider } from "@/state/cart-provider";
import { DocDraftProvider } from "@/state/doc-draft-provider";
import { I18nProvider, translate, useI18n } from "@/state/i18n-provider";
import { LayersProvider } from "@/state/layers-provider";
import { NavProvider } from "@/state/nav-provider";
import { RegisterProvider } from "@/state/register-provider";
import { ServicesProvider } from "@/state/services-context";
import { SessionProvider } from "@/state/session-provider";
import { ShopProvider } from "@/state/shop-provider";
import { ThemeProvider } from "@/state/theme-provider";

/** The provider tree, outermost first: theme → language → services → session → layers → shop data → cart → register → drafts → navigation. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <Runtime>{children}</Runtime>
      </I18nProvider>
    </ThemeProvider>
  );
}

function Runtime({ children }: { children: ReactNode }) {
  const { lang } = useI18n();
  const langRef = useRef(lang);
  langRef.current = lang;
  const lost = useRef<() => void>(() => undefined);
  return (
    <ServicesProvider onSessionLost={() => lost.current()} networkMessage={() => translate(langRef.current, "netErr")}>
      <SessionProvider onLost={lost}>
        <LayersProvider>
          <ShopProvider>
            <CartProvider>
              <RegisterProvider>
                <DocDraftProvider>
                  <NavProvider>{children}</NavProvider>
                </DocDraftProvider>
              </RegisterProvider>
            </CartProvider>
          </ShopProvider>
        </LayersProvider>
      </SessionProvider>
    </ServicesProvider>
  );
}

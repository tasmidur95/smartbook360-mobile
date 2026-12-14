"use client";

import { useEffect } from "react";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useNav } from "@/state/nav-provider";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { SPRITE } from "../common/sprite";
import { CartPage } from "../pages/cart-page";
import { ClosePage } from "../pages/close-page";
import { DocPage } from "../pages/doc-page";
import { OrdersPage } from "../pages/orders-page";
import { DuesPage, SuppliersPage } from "../pages/party-ledger-page";
import { ReceiptPage } from "../pages/receipt-page";
import { ReportPage } from "../pages/report-page";
import { SchedulePage } from "../pages/schedule-page";
import { ScanPage } from "../pages/scan-page";
import { LoginScreen } from "../screens/login-screen";
import { WelcomeScreen } from "../screens/welcome-screen";
import { AdjustSheet } from "../sheets/adjust-sheet";
import { CheckoutSheet } from "../sheets/checkout-sheet";
import { CollectSheet } from "../sheets/collect-sheet";
import { ExpenseSheet } from "../sheets/expense-sheet";
import { PartySheet } from "../sheets/party-sheet";
import { PickSheet } from "../sheets/pick-sheet";
import { NumberSheet } from "../sheets/number-sheet";
import { SourceSheet } from "../sheets/source-sheet";
import { HomeView } from "../views/home-view";
import { MoreView } from "../views/more-view";
import { ProductsView } from "../views/products-view";
import { SellView } from "../views/sell-view";
import { InstallPopup } from "./install-popup";
import { SplashScreen, useSplashHold } from "./splash-screen";
import { BottomNav } from "./bottom-nav";
import { CartBar } from "./cart-bar";

const VIEWS = { home: HomeView, sell: SellView, prod: ProductsView, more: MoreView } as const;

/** The whole signed-in app: the four tabs, the pages and sheets that slide over them, and the sign-in / register screens. */
export function AppShell() {
  const { lang } = useI18n();
  const { status } = useSession();
  const shop = useShop();
  const layers = useLayers();
  const { tab } = useNav();
  const holdSplash = useSplashHold();
  const signedIn = status === "authenticated";
  const { loadAll, reset } = shop;

  useEffect(() => {
    if (status === "authenticated") void loadAll();
    if (status === "anonymous") reset();
    // Load once per sign-in; loadAll changes identity with permissions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <div id="pwa-app-view" className={lang === "bn" ? "bn" : ""}>
      <div dangerouslySetInnerHTML={{ __html: `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${SPRITE}</svg>` }} />
      <div id="app">
        <div id="views">
          {(Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((id) => {
            const View = VIEWS[id];
            return (
              <section key={id} className={`view ${tab === id ? "on" : ""}`} id={`v-${id}`}>
                {signedIn && <View />}
              </section>
            );
          })}
        </div>
        {signedIn && (
          <>
            <CartBar />
            <BottomNav />
            <CartPage />
            <ReceiptPage />
            <DuesPage />
            <ReportPage />
            <ClosePage />
            <ScanPage />
            <DocPage />
            <OrdersPage />
            <SuppliersPage />
            <SchedulePage />
            <PickSheet />
            <CheckoutSheet />
            <AdjustSheet />
            <CollectSheet />
            <PartySheet />
            <ExpenseSheet />
            <SourceSheet />
            <NumberSheet />
            <WelcomeScreen />
          </>
        )}
        <InstallPopup />
        <LoginScreen hidden={status !== "anonymous"} />
        <SplashScreen visible={holdSplash || status === "booting" || (signedIn && shop.loading && !shop.syncedAt)} />
        <div id="toast" className={layers.toastVisible ? "on" : ""} role="status">
          <svg className="ic"><use href="#i-check" /></svg>
          <span>{layers.toastMessage}</span>
        </div>
      </div>
    </div>
  );
}

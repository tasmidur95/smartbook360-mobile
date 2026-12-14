"use client";

import { useEffect, useState } from "react";
import { withBase } from "@/core/config/base-path";

/** The shortest the splash stays up, so the animation is seen even when everything loads at once. */
const MIN_VISIBLE_MS = 1400;

/** True until the splash has been up for MIN_VISIBLE_MS. */
export function useSplashHold(): boolean {
  const [holding, setHolding] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setHolding(false), MIN_VISIBLE_MS);
    return () => clearTimeout(id);
  }, []);
  return holding;
}

/** The animated launch screen: the SmartBook360 icon pops in with ripples, then a progress sweep while data loads. */
export function SplashScreen({ visible }: { visible: boolean }) {
  return (
    <div id="boot" className={visible ? "" : "off"} role="status" aria-label="SmartBook360">
      <div className="splash-mark">
        <i className="ripple r1" />
        <i className="ripple r2" />
        <i className="ripple r3" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="splash-icon" src={withBase("/icon-192.png")} alt="" width={96} height={96} />
      </div>
      <div className="splash-title">SmartBook360</div>
      <div className="splash-sub">POS · Stock · Dues</div>
      <div className="splash-bar"><i /></div>
    </div>
  );
}

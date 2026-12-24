"use client";

import type { ReactNode, Ref } from "react";
import { useLayers, type LayerId } from "@/state/layers-provider";
import { Icon } from "./icon";

/** A full-height page that slides in from the right (cart, report, due book…). */
export function Page({ id, title, left, right, footer, children, bodyClassName = "page-b stack", dark }: { id: LayerId; title: ReactNode; left?: ReactNode; right?: ReactNode; footer?: ReactNode; children: ReactNode; bodyClassName?: string; dark?: boolean }) {
  const { isOpen, back, zIndex } = useLayers();
  return (
    <div style={{ zIndex: zIndex(id) }} className={`page ${isOpen(id) ? "on" : ""}`} id={id} aria-hidden={!isOpen(id)}>
      <div className="page-h">
        {left ?? <BackButton onClick={back} />}
        <h1>{title}</h1>
        {right ?? <span className="sp" />}
      </div>
      {dark ? children : <div className={bodyClassName}>{children}</div>}
      {footer}
    </div>
  );
}

export const BackButton = ({ onClick, icon = "left" }: { onClick: () => void; icon?: string }) => (
  <button className="ibtn" onClick={onClick} aria-label="Back">
    <Icon name={icon} />
  </button>
);

export const IconButton = ({ icon, onClick, label }: { icon: string; onClick: () => void; label: string }) => (
  <button className="ibtn" onClick={onClick} aria-label={label}>
    <Icon name={icon} />
  </button>
);

/**
 * A bottom sheet over a dimmed backdrop; tapping the backdrop goes back. It scrolls as a whole, unless it has a `footer`: then the
 * title, `pinned` and the footer stay in place and only the children scroll.
 */
export function Sheet({ id, title, subtitle, pinned, footer, bodyRef, children }: { id: LayerId; title: ReactNode; subtitle?: ReactNode; pinned?: ReactNode; footer?: ReactNode; bodyRef?: Ref<HTMLDivElement>; children: ReactNode }) {
  const { isOpen, back, zIndex } = useLayers();
  return (
    <div style={{ zIndex: zIndex(id) }} className={`wrap ${isOpen(id) ? "on" : ""}`} id={id} onClick={(e) => e.target === e.currentTarget && back()} aria-hidden={!isOpen(id)}>
      <div className={`sheet ${footer ? "framed" : "gap"}`}>
        <div className="grab" />
        <div className="hd">
          <div>
            <h3>{title}</h3>
            {subtitle !== undefined && <small>{subtitle}</small>}
          </div>
          <IconButton icon="x" onClick={back} label="Close" />
        </div>
        {pinned}
        {footer ? <div className="sheet-b" ref={bodyRef}>{children}</div> : children}
        {footer}
      </div>
    </div>
  );
}

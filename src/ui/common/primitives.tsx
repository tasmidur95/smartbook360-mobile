import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { localDigits } from "@/core/util/digits";
import { Icon } from "./icon";

export type Tone = "" | "green" | "amber" | "rose" | "blue" | "gray";

export const Tile = ({ tone = "", children, style }: { tone?: Tone; children: ReactNode; style?: CSSProperties }) => (
  <span className={`tile ${tone}`.trim()} style={style}>
    {children}
  </span>
);

export const Pill = ({ tone, children, className = "" }: { tone: Tone; children: ReactNode; className?: string }) => <span className={`pill ${tone} ${className}`.trim()}>{children}</span>;

export function Empty({ icon, title, hint, tone = "", style }: { icon?: string; title: string; hint?: string; tone?: Tone; style?: CSSProperties }) {
  return (
    <div className="empty" style={style}>
      {icon && (
        <Tile tone={tone}>
          <Icon name={icon} />
        </Tile>
      )}
      <b>{title}</b>
      {hint}
    </div>
  );
}

export function Stepper({ value, onMinus, onPlus, big }: { value: number; onMinus: () => void; onPlus: () => void; big?: boolean }) {
  const stop = (e: MouseEvent) => e.stopPropagation();
  return (
    <div className="stepper" onClick={stop}>
      <button onClick={onMinus} aria-label="−">
        <Icon name="minus" className="sm" />
      </button>
      <span className="amt" style={big ? { minWidth: 44, fontSize: 18 } : undefined}>
        {localDigits(value)}
      </span>
      <button className="add" onClick={onPlus} aria-label="+">
        <Icon name="plus" className="sm" />
      </button>
    </div>
  );
}

export function Seg<K extends string>({ options, value, onChange, small }: { options: readonly (readonly [K, string])[]; value: K | null; onChange: (k: K) => void; small?: boolean }) {
  return (
    <div className={`seg ${options.length > 3 ? "seg-many" : ""}`.trim()} style={{ gridTemplateColumns: `repeat(${options.length > 4 ? 3 : options.length}, 1fr)` }}>
      {options.map(([k, label]) => (
        <button key={k} className={value === k ? "on" : ""} style={small ? { fontSize: 12.5, padding: "4px 6px" } : undefined} onClick={() => onChange(k)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Chips<K extends string>({ options, value, onChange, style }: { options: readonly (readonly [K, ReactNode])[]; value?: K | null; onChange: (k: K) => void; style?: CSSProperties }) {
  return (
    <div className="chips" style={style}>
      {options.map(([k, label]) => (
        <button key={k} className={`chip ${value === k ? "on" : ""}`} onClick={() => onChange(k)}>
          {label}
        </button>
      ))}
    </div>
  );
}

export const SectionHead = ({ title, action }: { title: ReactNode; action?: ReactNode }) => (
  <div className="sec-h">
    <h2>{title}</h2>
    {action}
  </div>
);

export const Skeleton = ({ rows = 3 }: { rows?: number }) => (
  <>
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="skel" />
    ))}
  </>
);

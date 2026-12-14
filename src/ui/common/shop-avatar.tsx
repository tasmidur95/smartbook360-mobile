import type { CSSProperties } from "react";

/** The shop's badge: its first two letters on the brand colour (one place to restyle it). */
export function ShopAvatar({ name, size }: { name: string; size?: number }) {
  const style: CSSProperties | undefined = size ? { width: size, height: size, borderRadius: Math.round(size * 0.29) } : undefined;
  return (
    <div className="avatar" style={style} aria-hidden="true">
      {name ? name.slice(0, 2).toUpperCase() : "SB"}
    </div>
  );
}

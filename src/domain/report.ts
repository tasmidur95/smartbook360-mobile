import type { TxRecord, TxType } from "./types";

export type ReportFilter = "all" | "sales" | "purch" | "ret" | "exp" | "coll";

export const REPORT_FILTERS: Record<ReportFilter, TxType[] | null> = {
  all: null,
  sales: ["sale"],
  purch: ["purchase", "spay"],
  ret: ["sreturn", "preturn", "refundOut", "refundIn"],
  exp: ["expense"],
  coll: ["receipt"],
};

export const filterRows = (rows: TxRecord[], f: ReportFilter): TxRecord[] => rows.filter((r) => !REPORT_FILTERS[f] || REPORT_FILTERS[f]!.includes(r.type));

/** Is this kind of record money going out? Drives the sign and colour of a row. */
export const isOutflow = (type: TxType): boolean => type === "expense" || type === "purchase" || type === "sreturn" || type === "spay" || type === "refundOut";

/** Sales trend against yesterday, in percent (100 when there was nothing yesterday but there is a sale today). */
export function trendPercent(today: number, yesterday: number): number {
  if (yesterday > 0) return Math.round(((today - yesterday) / yesterday) * 100);
  return today > 0 ? 100 : 0;
}

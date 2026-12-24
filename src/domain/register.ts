import type { CashToday } from "./types";

/** The day's cash register, kept on the device (the API has no register). */
export interface RegisterState {
  date: string;
  open: boolean;
  opening: number;
  closed?: boolean;
  /** Counted minus expected at closing. */
  diff?: number;
  /** The cash counted at closing: the suggested opening for the next day. */
  nextOpening?: number;
}

/** What should be in the drawer: the opening cash plus today's cash movements. */
export const expectedDrawer = (opening: number, cash: CashToday): number => opening + cash.in - cash.out;

export type CloseOutcome = "balanced" | "short" | "over";
/** Compared in whole taka, because that is what is counted and shown. */
export const closeOutcome = (counted: number, expected: number): CloseOutcome => {
  const diff = Math.round(counted) - Math.round(expected);
  return diff === 0 ? "balanced" : diff < 0 ? "short" : "over";
};

/** Is a saved register today's, and open? */
export function isOpenToday(state: RegisterState | null, today: string): boolean {
  return !!state && state.date === today && state.open;
}

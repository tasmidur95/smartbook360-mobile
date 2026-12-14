"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { todayIso } from "@/core/util/dates";
import { readJson } from "@/core/util/storage";
import { isOpenToday, type RegisterState } from "@/domain/register";
import { useSession } from "./session-provider";
import { useStorage } from "./services-context";

interface Register {
  /** Today's register is open. */
  isOpen: boolean;
  opening: number;
  /** Closed earlier today: show the "register closed" welcome. */
  closedToday: boolean;
  /** Suggested opening cash (what was counted at the last closing). */
  suggestedOpening: number;
  open: (opening: number) => void;
  close: (counted: number, diff: number) => void;
}

const RegisterContext = createContext<Register | null>(null);

/** The day's cash register lives on the device (the API has none): opening cash, and whether the day was closed. */
export function RegisterProvider({ children }: { children: ReactNode }) {
  const { me } = useSession();
  const storage = useStorage();
  const key = `sb2.reg.${me?.tenant.id ?? "x"}`;
  const [state, setState] = useState<RegisterState | null>(null);

  useEffect(() => {
    setState(readJson<RegisterState>(storage, key));
  }, [storage, key]);

  const save = useCallback(
    (next: RegisterState) => {
      storage.set(key, JSON.stringify(next));
      setState(next);
    },
    [storage, key],
  );

  const value = useMemo<Register>(() => {
    const today = todayIso();
    const sameDay = state?.date === today;
    return {
      isOpen: isOpenToday(state, today),
      opening: state?.opening ?? 0,
      closedToday: !!(sameDay && state?.closed),
      suggestedOpening: state?.nextOpening ?? 0,
      open: (opening) => save({ date: today, open: true, opening }),
      close: (counted, diff) => save({ date: today, open: false, opening: state?.opening ?? 0, closed: true, diff, nextOpening: counted }),
    };
  }, [state, save]);

  return <RegisterContext.Provider value={value}>{children}</RegisterContext.Provider>;
}

export function useRegister(): Register {
  const c = useContext(RegisterContext);
  if (!c) throw new Error("RegisterProvider is missing");
  return c;
}

import type { Party } from "@/domain/types";

/** What the party sheet is opened with. `onPick` receives the chosen (or newly added) party. */
export interface PartyPickerPayload {
  kind: "customer" | "supplier";
  /** Offer the walk-in customer as a choice. */
  allowWalkIn: boolean;
  selectedId?: string;
  /** Only list and add (the due book's "+"): tapping a party does nothing. */
  manageOnly?: boolean;
  onPick?: (party: Party) => void;
}

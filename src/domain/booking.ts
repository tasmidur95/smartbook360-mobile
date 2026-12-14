import type { BookingAttempt } from "./cart";

export interface PaymentInput {
  paymentMethodId: string;
  moneyAccountId: string | null;
  amount: number;
  reference: string | null;
}

/** The draft / post API every trading document (sale, purchase) shares. */
export interface DocumentApi<TBody, TDoc> {
  create(body: TBody, key: string): Promise<TDoc>;
  get(id: string): Promise<TDoc>;
  post(id: string, payments: PaymentInput[] | null, key: string): Promise<TDoc>;
}

export interface BookedDocument {
  id: string;
  status: string;
  grandTotal: number;
}

/**
 * Books a document as posted: create a draft with the create key (remembering its id), then post it with the payment and the post key.
 * A retry continues the same draft instead of creating another, and an already-posted document is returned as it is.
 */
export async function bookDocument<TBody, TDoc extends BookedDocument>(
  api: DocumentApi<TBody, TDoc>,
  attempt: BookingAttempt,
  body: () => TBody,
  payments: (grandTotal: number) => PaymentInput[] | null,
): Promise<TDoc> {
  const doc = attempt.draftId ? await api.get(attempt.draftId) : await api.create(body(), attempt.createKey);
  attempt.draftId = doc.id;
  if (doc.status === "posted") return doc;
  return api.post(doc.id, payments(doc.grandTotal), attempt.postKey);
}

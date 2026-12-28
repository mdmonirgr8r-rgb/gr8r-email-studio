/** What a payment provider has to do for the marketplace. None is chosen yet, so `provider()` is null, paid templates cannot be bought, and nothing pretends otherwise. A provider is added here and nowhere else. */
export interface Payments {
  name: string;
  /** Opens a checkout for one order and returns its address. The order becomes `paid` only through `confirm`. */
  checkout(o: { order: string; title: string; price: number; currency: string; email: string; back: string }): Promise<{ url: string; ref: string }>;
  /** Reads a signed message of the provider. Null when the signature is wrong or it is about something else. */
  confirm(req: Request): Promise<{ order: string; ref: string; paid: boolean } | null>;
  refund(ref: string, amount: number): Promise<void>;
  /** Left out while payouts are made by hand. */
  payout?(creator: string, amount: number, currency: string): Promise<void>;
}
export const provider = (): Payments | null => null;

import type {
  AdapterDescriptor,
  CallContext,
  Offering,
  Provenance,
  Reservation,
  SupplierAdapter,
  SupplierCategory,
  SupplierResult,
} from "../types";

/**
 * Human fulfilment: a concierge works with the supplier by portal, email or
 * telephone. This is how nearly every Biluxr relationship operates today, and
 * it is a real integration — the adapter offers what staff have recorded
 * (offerings from approved providers, confirmations entered by staff) and
 * hands every state change to a person rather than pretending to automate it.
 */
export interface ManualDesk {
  /** Offerings from approved providers in Biluxr's own records. */
  offerings(category: SupplierCategory, marketSlug?: string): Promise<Offering[]>;
  /** A confirmation a staff member recorded from the supplier, if any. */
  recordedConfirmation(reservationId: string): Promise<Reservation | null>;
}

export function manualAdapter(
  descriptor: Omit<AdapterDescriptor, "test" | "status">,
  desk: ManualDesk,
): SupplierAdapter {
  const d: AdapterDescriptor = { ...descriptor, status: "manual", test: false };
  const provenance = (cls: Provenance["availabilityClass"], source: string): Provenance => ({
    adapterId: d.id,
    method: d.method,
    source,
    retrievedAt: new Date().toISOString(),
    expiresAt: null,
    availabilityClass: cls,
    test: false,
  });
  const handoff = async (what: string): Promise<SupplierResult<never>> => ({
    ok: false,
    error: {
      code: "requires_human",
      message: `A concierge ${what} with the supplier directly (${d.method}), then records the outcome.`,
      retryable: false,
    },
  });
  return {
    descriptor: d,
    async search(q) {
      const list = await desk.offerings(q.category, q.marketSlug);
      // Never stronger than "request": nothing here is held or priced.
      return {
        ok: true,
        data: list.map((o) => ({
          ...o,
          availabilityClass: o.availabilityClass === "editorial" ? "editorial" : "request",
          price: undefined,
        })),
        provenance: provenance("request", "Biluxr provider records"),
      };
    },
    async confirmation(reservationId: string, _ctx: CallContext) {
      const r = await desk.recordedConfirmation(reservationId);
      if (!r) return handoff("confirms the reservation");
      return {
        ok: true,
        data: r,
        provenance: provenance(
          r.status === "confirmed" ? "verified" : "request",
          "Staff-recorded supplier confirmation",
        ),
      };
    },
    quote: () => handoff("requests a quote"),
    reserve: () => handoff("places the reservation"),
    cancel: () => handoff("requests the cancellation"),
    change: () => handoff("requests the change"),
    message: () => handoff("sends the message"),
  };
}

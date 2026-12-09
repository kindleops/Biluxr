import type {
  AdapterDescriptor,
  Capability,
  SupplierAdapter,
  SupplierError,
  SupplierResult,
} from "../types";

/**
 * The boundary for a supplier programme that publishes an API but is not
 * connected. Its shape is declared so the rest of Biluxr can be built against
 * it; every call answers with what is missing. No client is written against
 * a supplier's API until Biluxr holds credentials and an agreement — so no
 * response here is ever invented.
 */
export function programAdapter(
  d: Omit<AdapterDescriptor, "test"> & { hasCredentials: boolean },
): SupplierAdapter {
  const { hasCredentials, ...descriptor } = d;
  const error = (): SupplierError =>
    hasCredentials
      ? {
          code: "agreement_required",
          message: `${d.name}: credentials are present, but no client is enabled until the agreement is signed and the sandbox certification is complete.`,
          retryable: false,
          requirements: d.requirements,
        }
      : {
          code: "credentials_required",
          message: `${d.name} is not connected. ${d.requirements[0] ?? ""}`.trim(),
          retryable: false,
          requirements: d.requirements,
        };
  const refuse = async (): Promise<SupplierResult<never>> => ({ ok: false, error: error() });
  const adapter: SupplierAdapter = { descriptor: { ...descriptor, test: false } };
  const methods: Partial<Record<Capability, keyof SupplierAdapter>> = {
    search: "search",
    availability: "availability",
    quote: "quote",
    rates: "rates",
    benefits: "benefits",
    reservation: "reserve",
    confirmation: "confirmation",
    cancellation: "cancel",
    refund: "refund",
    change: "change",
    messaging: "message",
    documents: "documents",
    webhooks: "parseWebhook",
  };
  for (const c of d.capabilities) {
    const m = methods[c];
    if (m && m !== "descriptor") (adapter as unknown as Record<string, unknown>)[m] = refuse;
  }
  return adapter;
}

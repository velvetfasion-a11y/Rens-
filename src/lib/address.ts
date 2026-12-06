import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

export type AddressSuggestion = {
  id: string;
  /** Street and house number as one line, in the local order. */
  line: string;
  postcode: string;
  city: string;
  state: string;
  /** ISO 3166-1 alpha-2 */
  countryCode: string;
  /** False when only a street was found and no number was typed. */
  complete: boolean;
};

function readSearch(input: unknown) {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return {
    q: String(raw.q ?? "").slice(0, 160),
    country: String(raw.country ?? "").slice(0, 2),
  };
}

/** Address suggestions for the delivery form. Never throws: no suggestions just means the customer types it. */
export const suggestAddresses = createServerFn({ method: "POST" })
  .inputValidator(readSearch)
  .handler(async ({ data }): Promise<AddressSuggestion[]> => {
    try {
      const { allowed, searchAddresses } = await import("@/lib/address.server");
      const request = getRequest();
      const ip = request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
      if (!allowed(ip)) return [];
      return await searchAddresses(data.q, data.country);
    } catch (err) {
      console.error("[suggestAddresses]", err instanceof Error ? err.message : err);
      return [];
    }
  });

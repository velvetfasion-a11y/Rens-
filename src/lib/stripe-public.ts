/**
 * Rensé's Stripe publishable key. Publishable keys are public by design (they ship to every browser);
 * the secret key stays on the server in STRIPE_SECRET_KEY. Set VITE_STRIPE_PUBLISHABLE_KEY to override.
 */
const FALLBACK_KEY = "pk_live_51TcRT54CnYstVm6mIUUDNNP3WgzgsoHBTYZp8t0JYTHjU4oD0klUL7o1R3gyp3yQCmzHruGxV8lpsRHJMyx3Texm00fk6hPvOQ";

export function stripePublishableKey(): string {
  const fromEnv = (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined)?.trim() ?? "";
  return fromEnv.startsWith("pk_") ? fromEnv : FALLBACK_KEY;
}

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, X } from "lucide-react";
import { AddressField } from "@/components/address-field";
import { EmbeddedPay } from "@/components/embedded-pay";
import {
  COUNTRIES,
  needsPostcode,
  needsState,
  postcodeLabel,
  regionForCountry,
  showsState,
  stateLabel,
} from "@/data/countries";
import {
  formatPrice,
  JOURNAL,
  shippingCost,
  shippingDays,
} from "@/data/journal";
import { useAtelier } from "@/lib/atelier";
import { type OrderInput } from "@/lib/orders";

export function PayDialog() {
  const open = useAtelier((state) => state.payOpen);
  const setOpen = useAtelier((state) => state.setPayOpen);
  const qty = useAtelier((state) => state.qty);
  const [order, setOrder] = useState<OrderInput | null>(null);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [postal, setPostal] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [countryCode, setCountryCode] = useState("SE");
  const [agreed, setAgreed] = useState(false);

  const goods = JOURNAL.price * qty;
  const country = countryCode ? regionForCountry(countryCode) : "";
  const postalOk = Boolean(postal.trim()) || !needsPostcode(countryCode);
  const stateOk = Boolean(state.trim()) || !needsState(countryCode);
  const addressReady = Boolean(
    address.trim() && postalOk && city.trim() && stateOk && country,
  );
  const delivery = addressReady ? shippingCost(qty, country) : null;
  const due = goods + (delivery ?? 0);
  const days = addressReady ? shippingDays(country) : null;

  function close(next: boolean) {
    setOpen(next);
    if (!next) {
      setError("");
      setAgreed(false);
      setOrder(null);
    }
  }

  function pay() {
    if (!email.includes("@") || !email.includes(".")) {
      setError("Enter an email address.");
      return;
    }
    if (
      !fullName.trim() ||
      !address.trim() ||
      !postalOk ||
      !city.trim() ||
      !country
    ) {
      setError("Enter the name and the address for delivery.");
      return;
    }
    if (!stateOk) {
      setError(`Enter the ${stateLabel(countryCode).toLowerCase()}.`);
      return;
    }
    if (!agreed) {
      setError("Agree to the copyright terms to purchase.");
      return;
    }
    setError("");
    // The method is chosen in Stripe's form; the order email reads the real one after payment.
    setOrder({
      name: fullName,
      email,
      address,
      postal,
      city,
      country,
      countryCode,
      state: showsState(countryCode) ? state : "",
      qty,
      method: "card",
      phone,
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Overlay className="veil fixed inset-0 z-50 bg-ink/50" />
        <Dialog.Content className="pay-sheet bag fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white outline-none">
          <div className="flex items-center justify-between px-8 pt-6 pb-4">
            <Dialog.Title className="text-[2rem] leading-none font-light text-ink">
              Payment
            </Dialog.Title>
            <Dialog.Close
              className="press grid size-11 place-items-center text-ink"
              aria-label="Close payment"
            >
              <X className="size-5" strokeWidth={1} />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            Pay for the Guided Healing Journal. Card details are entered in
            Stripe's secure form, not stored on this site.
          </Dialog.Description>

          <div className="min-h-0 flex-1 overflow-y-auto px-8 py-2">
            {order ? (
              <>
                <div className="flex items-center justify-between gap-4 border-t border-ink/[0.08] pt-5 pb-5">
                  <div className="min-w-0">
                    <p className="text-lg leading-tight font-light text-ink">
                      {JOURNAL.name}{" "}
                      <span className="text-mute tabular-nums">× {qty}</span>
                    </p>
                    <p className="mt-1 truncate text-[13px] text-mute">
                      {order.name}, {order.address}, {order.postal} {order.city}
                    </p>
                  </div>
                  <p className="shrink-0 text-base font-normal text-ink tabular-nums">
                    {formatPrice(due)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOrder(null)}
                  className="mb-4 inline-flex items-center gap-1 text-[12px] tracking-wide text-mute underline decoration-ink/20 underline-offset-4"
                >
                  <ChevronLeft
                    className="size-3.5"
                    strokeWidth={1.25}
                    aria-hidden="true"
                  />
                  Edit delivery
                </button>
                <EmbeddedPay order={order} />
              </>
            ) : (
              <>
                <div className="flex gap-5 border-t border-ink/[0.08] pt-8 pb-8">
                  <div className="relative h-36 shrink-0 overflow-hidden rounded-[1px] shadow-[1px_2px_8px_-2px_rgba(31,26,23,0.3),1px_1px_2px_rgba(31,26,23,0.12)] aspect-[640/980]">
                    <img
                      src="/images/journal-real.webp"
                      alt=""
                      width={640}
                      height={980}
                      className="h-full w-full object-cover"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-[5px] bg-gradient-to-r from-ink/25 to-transparent"
                    />
                  </div>
                  <div className="min-w-0 flex-1 self-center">
                    <p className="text-2xl leading-tight font-light text-ink">
                      {JOURNAL.name}
                    </p>
                    <p className="mt-1.5 font-serif text-base text-mute italic">
                      A private transformation
                    </p>
                    <p className="mt-4 text-base font-normal text-ink tabular-nums">
                      {formatPrice(goods)}
                    </p>
                    <p className="mt-1 text-[13px] text-mute tabular-nums">
                      Qty {qty}
                    </p>
                  </div>
                </div>

                <p className="text-[10px] tracking-[0.28em] text-mute uppercase">
                  Delivery
                </p>
                <div className="mt-3">
                  <Field
                    label="Email"
                    value={email}
                    onChange={setEmail}
                    autoComplete="email"
                    type="email"
                  />
                  <Field
                    label="Full name"
                    value={fullName}
                    onChange={setFullName}
                    autoComplete="name"
                  />
                  <Field
                    label="Phone (optional)"
                    value={phone}
                    onChange={setPhone}
                    autoComplete="tel"
                    type="tel"
                  />
                  <AddressField
                    label="Address"
                    value={address}
                    onChange={setAddress}
                    country={countryCode}
                    autoComplete="address-line1"
                    onPick={(pick) => {
                      setAddress(pick.line);
                      setPostal(pick.postcode);
                      setCity(pick.city);
                      setState(pick.state);
                      setCountryCode(pick.countryCode);
                    }}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Field
                      label={postcodeLabel(countryCode)}
                      value={postal}
                      onChange={setPostal}
                      autoComplete="postal-code"
                    />
                    <Field
                      label="City"
                      value={city}
                      onChange={setCity}
                      autoComplete="address-level2"
                    />
                  </div>
                  {showsState(countryCode) ? (
                    <Field
                      label={stateLabel(countryCode)}
                      value={state}
                      onChange={setState}
                      autoComplete="address-level1"
                    />
                  ) : null}
                  <label className="mt-4 block">
                    <span className="text-[11px] tracking-wide text-mute">
                      Country
                    </span>
                    <select
                      value={countryCode}
                      autoComplete="country"
                      onChange={(event) => setCountryCode(event.target.value)}
                      className="pay-field mt-1"
                    >
                      <option value="">Select</option>
                      {COUNTRIES.map(([code, name]) => (
                        <option key={code} value={code}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {addressReady && delivery !== null ? (
                    <div className="mt-6 bg-cream px-5 py-4 text-[15px] text-ink">
                      <div className="flex justify-between gap-4">
                        <span>Journal</span>
                        <span className="tabular-nums">
                          {formatPrice(goods)}
                        </span>
                      </div>
                      <div className="mt-2 flex justify-between gap-4">
                        <span>Delivery</span>
                        <span className="tabular-nums">
                          {delivery === 0 ? "Free" : formatPrice(delivery)}
                        </span>
                      </div>
                      {days ? (
                        <p className="mt-2 text-[13px] text-mute">{days}</p>
                      ) : null}
                      <div className="mt-3 flex justify-between gap-4 border-t border-ink/10 pt-3 text-base font-normal">
                        <span>Total</span>
                        <span className="tabular-nums">{formatPrice(due)}</span>
                      </div>
                    </div>
                  ) : null}
                </div>
                {error ? (
                  <p className="mt-3 text-sm text-red-700">{error}</p>
                ) : null}
              </>
            )}
          </div>

          {order ? null : (
            <div className="border-t border-ink/[0.08] px-8 pt-5 pb-8">
              <label className="mb-5 flex items-start gap-3 text-[13px] leading-relaxed text-ink">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(event) => setAgreed(event.target.checked)}
                  className="mt-0.5 size-4 accent-[#5a2c33]"
                />
                <span>
                  I agree to the{" "}
                  <a
                    href="/copyright"
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-ink/20 underline-offset-4"
                  >
                    copyright terms
                  </a>{" "}
                  and the{" "}
                  <a
                    href="/privacy"
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-ink/20 underline-offset-4"
                  >
                    privacy notice
                  </a>
                  .
                </span>
              </label>
              <button
                type="button"
                onClick={pay}
                className="btn-primary btn-primary-long press w-full disabled:opacity-50"
              >
                {`Continue to payment · ${formatPrice(addressReady ? due : goods)}`}
              </button>
              <p className="mt-4 text-center text-[13px] text-mute">
                Card, Apple Pay or Klarna. Payment is handled securely by
                Stripe.
              </p>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Field({
  label,
  value,
  onChange,
  autoComplete,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  type?: string;
}) {
  const id = `pay-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <label htmlFor={id} className="mt-4 block">
      <span className="text-[11px] tracking-wide text-mute">{label}</span>
      <input
        id={id}
        value={value}
        type={type}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        className="pay-field mt-1"
      />
    </label>
  );
}

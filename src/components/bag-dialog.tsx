import * as Dialog from "@radix-ui/react-dialog";
import { Minus, Plus, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { formatPrice, JOURNAL, SHIPPING } from "@/data/journal";
import { trackInitiateCheckout } from "@/components/meta-pixel";
import { useAtelier } from "@/lib/atelier";

const JOURNAL_IMAGE = "/images/journal-real.webp";

export function BagDialog() {
  const open = useAtelier((state) => state.bagOpen);
  const setOpen = useAtelier((state) => state.setBagOpen);
  const qty = useAtelier((state) => state.qty);
  const setQty = useAtelier((state) => state.setQty);
  const setPayOpen = useAtelier((state) => state.setPayOpen);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="veil fixed inset-0 z-50 bg-ink/50" />
        <Dialog.Content className="bag fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white outline-none">
          <div className="flex items-center justify-between px-8 pt-6 pb-4">
            <Dialog.Title className="text-[2rem] leading-none font-light text-ink">Your bag</Dialog.Title>
            <Dialog.Close className="press grid size-11 place-items-center text-ink" aria-label="Close bag">
              <X className="size-5" strokeWidth={1} />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            The Guided Healing Journal in your bag.
          </Dialog.Description>

          <div className="flex-1 overflow-y-auto px-8">
            {qty === 0 ? (
              <div className="flex min-h-64 flex-col items-center justify-center text-center">
                <p className="font-serif text-2xl font-light text-ink">Your bag is empty.</p>
              </div>
            ) : (
              <>
              <div className="flex gap-5 border-t border-ink/[0.08] pt-8">
                <div className="relative h-36 shrink-0 overflow-hidden rounded-[1px] shadow-[1px_2px_8px_-2px_rgba(31,26,23,0.3),1px_1px_2px_rgba(31,26,23,0.12)] aspect-[640/980]">
                  <img
                    src={JOURNAL_IMAGE}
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
                  <p className="text-2xl leading-tight font-light text-ink">{JOURNAL.name}</p>
                  <p className="mt-1.5 font-serif text-base text-mute italic">A private transformation</p>
                  <p className="mt-4 text-base font-normal text-ink tabular-nums">{formatPrice(JOURNAL.price)}</p>
                  <div className="mt-5 inline-flex items-center border border-ink/15">
                    <button
                      type="button"
                      className="press grid size-10 place-items-center text-ink"
                      onClick={() => setQty(qty - 1)}
                      aria-label="Decrease quantity"
                    >
                      <Minus className="size-3.5" strokeWidth={1} />
                    </button>
                    <span className="min-w-9 text-center text-base font-normal tabular-nums text-ink">{qty}</span>
                    <button
                      type="button"
                      className="press grid size-10 place-items-center text-ink"
                      onClick={() => setQty(qty + 1)}
                      aria-label="Increase quantity"
                    >
                      <Plus className="size-3.5" strokeWidth={1} />
                    </button>
                  </div>
                </div>
              </div>
              {qty > 0 ? (
                <div className="mt-10 flex items-baseline justify-between border-t border-ink/[0.08] pt-6">
                  <span className="text-[10px] tracking-[0.28em] text-mute uppercase">Subtotal</span>
                  <span className="text-xl font-normal text-ink tabular-nums">
                    {formatPrice(JOURNAL.price * qty)}
                  </span>
                </div>
              ) : null}
              </>
            )}
          </div>

          <div className="px-8 pt-2 pb-8">
            <button
              type="button"
              className="btn-primary press w-full"
              onClick={() => {
                if (qty === 0) {
                  setOpen(false);
                  return;
                }
                setOpen(false);
                setPayOpen(true);
                trackInitiateCheckout(qty, JOURNAL.price * qty);
              }}
            >
              {qty === 0 ? "Return" : "Continue to payment"}
            </button>
            {qty > 0 ? (
              <p className="mt-5 text-center text-[13px] leading-relaxed text-mute">
                Shipping {SHIPPING.sweden} kr Sweden · {SHIPPING.international} kr Europe
                <br />
                Free shipping from {SHIPPING.freeFrom} journals
                <br />
                Secure checkout with Stripe
                <br />
                <Link
                  to="/returns"
                  onClick={() => setOpen(false)}
                  className="underline decoration-ink/20 underline-offset-4"
                >
                  14-day refund
                </Link>
              </p>
            ) : (
              <Link
                to="/returns"
                onClick={() => setOpen(false)}
                className="mt-5 block text-center text-[13px] text-mute underline decoration-ink/20 underline-offset-4"
              >
                14-day refund
              </Link>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

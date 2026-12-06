import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DispatchStats } from "@/components/dispatch-stats";
import { listDispatchOrders, markOrderSent } from "@/lib/dispatch";

type Order = {
  id: string;
  placed: string;
  name: string;
  email: string;
  city: string;
  qty: number;
  phone: string | null;
  trackingNumber: string | null;
  sent: boolean;
};

export const Route = createFileRoute("/dispatch")({
  head: () => ({
    meta: [
      { title: "Dispatch | RENSÉ" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DispatchPage,
});

function DispatchPage() {
  const [code, setCode] = useState("");
  const [ready, setReady] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");
  const [tracking, setTracking] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<"orders" | "stats">("orders");
  const light = Boolean(ready) && tab === "stats";

  async function open() {
    setError("");
    try {
      const next = await listDispatchOrders({ data: { key: code } });
      setOrders(next);
      setReady(code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That code is not recognised.");
    }
  }

  async function send(id: string) {
    setPending(id);
    setError("");
    try {
      const trackingNumber = (tracking[id] ?? "").replace(/\s+/g, "");
      await markOrderSent({ data: { key: ready, id, trackingNumber } });
      setOrders((current) =>
        current.map((order) =>
          order.id === id ? { ...order, sent: true, trackingNumber: trackingNumber || null } : order,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "The note could not be sent.");
    } finally {
      setPending("");
    }
  }

  return (
    <main className={`min-h-screen ${light ? "bg-cream" : "bg-ink"}`}>
      <div className={`mx-auto px-5 py-16 sm:px-6 sm:py-20 ${light ? "max-w-3xl" : "max-w-xl"}`}>
        <Link to="/" className={`text-sm underline underline-offset-4 ${light ? "text-wine" : "text-ivory"}`}>
          RENSÉ
        </Link>
        <p className={`mt-12 text-xs tracking-label uppercase ${light ? "text-gold-deep" : "text-gold"}`}>Dispatch</p>
        <h1 className={`mt-4 text-4xl ${light ? "font-light text-wine" : "text-ivory"}`}>
          {light ? "Stats" : "On its way"}
        </h1>
        {ready ? (
          <div role="tablist" aria-label="Dispatch" className="mt-8 flex gap-6 border-b border-current/15 text-sm">
            {(["orders", "stats"] as const).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`-mb-px h-11 border-b-2 capitalize ${
                  tab === id
                    ? light
                      ? "border-wine text-wine"
                      : "border-ivory text-ivory"
                    : light
                      ? "border-transparent text-mute"
                      : "border-transparent text-mute"
                }`}
              >
                {id}
              </button>
            ))}
          </div>
        ) : null}
        {ready && tab === "stats" ? <DispatchStats code={ready} /> : null}
        {ready && tab === "orders" ? (
          <ul className="mt-12">
            {orders.length === 0 ? <li className="text-lg text-mute">No orders yet.</li> : null}
            {orders.map((order) => (
              <li key={order.id} className="flex items-center justify-between gap-6 border-t border-ivory/15 py-5">
                <div>
                  <p className="text-lg text-ivory">{order.name}</p>
                  <p className="mt-1 text-sm text-mute">
                    {order.city} · {order.qty} · {order.placed}
                  </p>
                  {order.phone ? <p className="mt-1 text-sm text-mute">Phone {order.phone}</p> : null}
                  {order.sent && order.trackingNumber ? (
                    <p className="mt-1 text-sm text-mute">PostNord {order.trackingNumber}</p>
                  ) : null}
                </div>
                {order.sent ? null : (
                  <input
                    value={tracking[order.id] ?? ""}
                    onChange={(event) => setTracking((current) => ({ ...current, [order.id]: event.target.value }))}
                    placeholder="PostNord tracking ID"
                    aria-label={`PostNord tracking ID for ${order.name}`}
                    className="h-10 w-44 min-w-0 shrink border border-ivory/20 bg-transparent px-3 text-sm text-ivory outline-none placeholder:text-mute"
                    autoComplete="off"
                  />
                )}
                <button
                  type="button"
                  disabled={order.sent || pending === order.id}
                  onClick={() => void send(order.id)}
                  className="press h-10 shrink-0 border border-ivory/30 px-4 text-sm text-ivory disabled:opacity-40"
                >
                  {order.sent ? "Sent" : pending === order.id ? "Sending" : "On its way"}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {!ready ? (
          <form
            className="mt-12"
            onSubmit={(event) => {
              event.preventDefault();
              void open();
            }}
          >
            <label className="block text-sm text-mute" htmlFor="dispatch-code">
              Code
            </label>
            <input
              id="dispatch-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className="mt-2 h-12 w-full border border-ivory/20 bg-transparent px-3 text-ivory outline-none"
              autoComplete="off"
            />
            <button type="submit" className="press mt-6 h-12 w-full bg-ivory text-sm text-ink">
              Open orders
            </button>
          </form>
        ) : null}
        {error ? <p className="mt-6 text-sm text-ivory">{error}</p> : null}
      </div>
    </main>
  );
}

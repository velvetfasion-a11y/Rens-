import { timingSafeEqual } from "node:crypto";
import { regionForPlace } from "@/data/countries";
import { shippingDays } from "@/data/journal";

const places: Record<string, string> = {
  sweden: "Sweden",
  europe: "Europe",
  world: "Outside Europe",
};

export type DispatchOrder = {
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

function dispatchKey() {
  return process.env.DISPATCH_KEY?.trim() ?? "";
}

/** PostNord shipment IDs are letters and digits. Empty means "no tracking number". */
export function readTrackingNumber(value: string): string | null {
  const id = value.replace(/\s+/g, "");
  if (!id) return null;
  if (!/^[A-Za-z0-9._-]{5,40}$/.test(id)) {
    throw new Error("Enter the PostNord tracking number with letters and digits only, or leave it empty.");
  }
  return id;
}

export function assertDispatchKey(key: string) {
  const expected = dispatchKey();
  const given = Buffer.from(key);
  const wanted = Buffer.from(expected);
  if (!expected || given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
    throw new Error("That code is not recognised.");
  }
}

export async function listOrders(): Promise<DispatchOrder[]> {
  const { getSql } = await import("@/lib/db");
  const sql = await getSql();
  const rows = await sql<{
    id: string;
    placed: string;
    customer_name: string;
    customer_email: string;
    city: string;
    qty: number;
    phone: string | null;
    tracking_number: string | null;
    shipped_at: string | null;
  }>`
    select id,
      to_char(created_at, 'DD Mon') as placed,
      customer_name,
      customer_email,
      city,
      qty,
      phone,
      tracking_number,
      shipped_at::text as shipped_at
    from orders
    order by created_at desc
    limit 40
  `;
  return rows.map((row) => ({
    id: row.id,
    placed: row.placed,
    name: row.customer_name,
    email: row.customer_email,
    city: row.city,
    qty: Number(row.qty),
    phone: row.phone,
    trackingNumber: row.tracking_number,
    sent: Boolean(row.shipped_at),
  }));
}

export async function sendShipped(id: string, trackingInput = "") {
  const trackingNumber = readTrackingNumber(trackingInput);
  const { getSql } = await import("@/lib/db");
  const sql = await getSql();
  const rows = await sql<{
    id: string;
    customer_name: string;
    customer_email: string;
    address: string;
    postal: string;
    city: string;
    country: string;
    qty: number;
    shipped_at: string | null;
  }>`
    select id, customer_name, customer_email, address, postal, city, country, qty, shipped_at::text as shipped_at
    from orders
    where id = ${id}
  `;
  const order = rows[0];
  if (!order) throw new Error("That order was not found.");
  if (order.shipped_at) return;
  const region = regionForPlace(order.country);
  const { sendOnTheWay } = await import("@/lib/mail.server");
  await sendOnTheWay({
    customerEmail: order.customer_email,
    name: order.customer_name,
    address: order.address,
    postal: order.postal,
    city: order.city,
    country: places[order.country] ?? order.country,
    days: shippingDays(region),
    qty: Number(order.qty),
    trackingNumber,
  });
  await sql`
    update orders
    set shipped_at = now(), tracking_number = ${trackingNumber}, carrier = 'postnord'
    where id = ${id}
  `;
}

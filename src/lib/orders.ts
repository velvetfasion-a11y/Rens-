import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { JOURNAL, shippingCost, shippingDays, type ShipRegion } from "@/data/journal";
import { stripeClient } from "@/lib/stripe.server";
import { countryName, isCountryCode, needsPostcode, regionForCountry } from "@/data/countries";

const SHOP = "hello@rense.se";

const countries: Record<Exclude<ShipRegion, "">, string> = {
  sweden: "Sweden",
  europe: "Europe",
  world: "Outside Europe",
};

/** The country as written on labels and emails: the real country, or the old band for orders without one. */
function placeOf(order: OrderInput) {
  return order.countryCode ? countryName(order.countryCode) : countries[order.country];
}

export const methods = {
  apple: "Apple Pay",
  card: "Card",
  paypal: "PayPal",
  klarna: "Klarna",
} as const;

export type OrderInput = {
  name: string;
  email: string;
  address: string;
  postal: string;
  city: string;
  /** Shipping band, always derived from the country when there is one. */
  country: Exclude<ShipRegion, "">;
  /** ISO 3166-1 alpha-2. Empty only for orders placed before the worldwide country list. */
  countryCode: string;
  /** State or province for countries where it belongs in the address. Folded into city by readOrder. */
  state?: string;
  qty: number;
  method: keyof typeof methods;
  /** Optional. Shown on /dispatch so it can be pasted into PostNord for SMS notices. */
  phone: string;
};

function clean(value: string, max: number) {
  return value.trim().slice(0, max);
}

export function readOrder(input: unknown): OrderInput {
  if (!input || typeof input !== "object") throw new Error("Enter the delivery details.");
  const raw = input as Record<string, unknown>;
  const name = clean(String(raw.name ?? ""), 200);
  const email = clean(String(raw.email ?? ""), 200);
  const address = clean(String(raw.address ?? ""), 300);
  const postal = clean(String(raw.postal ?? ""), 20);
  const baseCity = clean(String(raw.city ?? ""), 120);
  const phone = clean(String(raw.phone ?? ""), 30);
  const rawCode = String(raw.countryCode ?? "").trim().toUpperCase();
  const countryCode = isCountryCode(rawCode) ? rawCode : "";
  const state = clean(String(raw.state ?? ""), 80);
  const method = raw.method;
  const qty = Number(raw.qty);
  let country: Exclude<ShipRegion, ""> | null = null;
  if (countryCode) country = regionForCountry(countryCode);
  else if (raw.country === "sweden" || raw.country === "europe" || raw.country === "world") country = raw.country;
  const postalOptional = countryCode !== "" && !needsPostcode(countryCode);
  if (!name || !address || !baseCity || (!postal && !postalOptional)) {
    throw new Error("Enter the name and the address for delivery.");
  }
  if (!email.includes("@") || !email.includes(".")) throw new Error("Enter an email address.");
  if (!country) throw new Error("Choose a country.");
  if (method !== "apple" && method !== "card" && method !== "paypal" && method !== "klarna") {
    throw new Error("Choose a way to pay.");
  }
  if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new Error("Choose a quantity.");
  if (phone && !/^\+?[0-9 ()-]{6,30}$/.test(phone)) {
    throw new Error("Enter a valid phone number, or leave it empty.");
  }
  // There is no state column: it travels with the city ("Portland, Oregon") so labels, mail and Stripe all carry it.
  const city =
    state && !baseCity.toLowerCase().includes(state.toLowerCase()) ? `${baseCity}, ${state}`.slice(0, 200) : baseCity;
  return { name, email, address, postal, city, country, countryCode, qty, method, phone };
}

function orderText(order: OrderInput, goods: number, delivery: number) {
  const place = placeOf(order);
  const days = shippingDays(order.country);
  return [
    "New order for the Guided Healing Journal.",
    "",
    `Name: ${order.name}`,
    `Email: ${order.email}`,
    order.phone ? `Phone: ${order.phone}` : "",
    `Address: ${order.address}`,
    `Postcode: ${order.postal}`,
    `City: ${order.city}`,
    `Country: ${place}`,
    "",
    `Quantity: ${order.qty}`,
    `Journal: ${goods} kr`,
    `Delivery: ${delivery === 0 ? "Free" : `${delivery} kr`}`,
    `Total: ${goods + delivery} kr`,
    `Payment: ${methods[order.method]}`,
    days ? `Delivery time: ${days}` : "Delivery time: to be confirmed",
    "",
    "Send the journal to the address above.",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

function receiptText(order: OrderInput, _goods: number, _delivery: number) {
  const place = placeOf(order);
  const days = shippingDays(order.country);
  return [
    "Thank you. Your order is confirmed.",
    "",
    "The Guided Healing Journal is being prepared and will leave for you shortly.",
    `Quantity: ${order.qty}`,
    days ? `Arrives in: ${days}` : "",
    "",
    "Delivering to:",
    order.name,
    order.address,
    `${order.postal} ${order.city}`,
    place,
    "",
    "Rensé Advisory",
    "Brommavägen 7, Kramfors, Sweden",
    SHOP,
  ]
    .filter((line) => line !== "")
    .join("\n");
}

function requestOrigin() {
  const request = getRequest();
  if (!request) throw new Error("The checkout could not be started. Try again.");
  return new URL(request.url).origin;
}

function checkoutBase(order: OrderInput) {
  const delivery = shippingCost(order.qty, order.country) ?? 0;
  const lineItems: { price_data: { currency: string; product_data: { name: string }; unit_amount: number }; quantity: number }[] = [
    {
      price_data: {
        currency: "sek",
        product_data: { name: JOURNAL.name },
        unit_amount: JOURNAL.price * 100,
      },
      quantity: order.qty,
    },
  ];
  if (delivery > 0) {
    lineItems.push({
      price_data: {
        currency: "sek",
        product_data: { name: "Delivery" },
        unit_amount: delivery * 100,
      },
      quantity: 1,
    });
  }
  return {
    mode: "payment" as const,
    currency: "sek",
    customer_email: order.email,
    // Current Stripe API uses allowed_payment_method_types (payment_method_types is no longer a create param).
    // card still includes Apple Pay and Google Pay wallets once the domains are registered.
    allowed_payment_method_types: ["card", "klarna"],
    wallet_options: { link: { display: "never" as const } },
    line_items: lineItems,
    metadata: {
      name: order.name,
      email: order.email,
      address: order.address,
      postcode: order.postal,
      city: order.city,
      country: order.country,
      country_code: order.countryCode,
      quantity: String(order.qty),
      method: order.method,
      ...(order.phone ? { phone: order.phone } : {}),
    },
  };
}

/** Hosted Stripe Checkout (redirect). Kept as the fallback when the on-site form can't load. */
export const createStripeCheckout = createServerFn({ method: "POST" })
  .inputValidator(readOrder)
  .handler(async ({ data: order }) => {
    const stripe = stripeClient();
    const origin = requestOrigin();
    const session = await stripe.checkout.sessions.create({
      ...checkoutBase(order),
      success_url: `${origin}/order/complete?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/`,
    });
    if (!session.url) throw new Error("The checkout could not be started. Try again.");
    return { url: session.url };
  });

/** Same session as the hosted checkout, rendered on rense.se with Stripe's embedded form. */
export const createEmbeddedCheckout = createServerFn({ method: "POST" })
  .inputValidator(readOrder)
  .handler(async ({ data: order }) => {
    const stripe = stripeClient();
    const origin = requestOrigin();
    const session = await stripe.checkout.sessions.create({
      ...checkoutBase(order),
      ui_mode: "embedded_page",
      return_url: `${origin}/order/complete?session_id={CHECKOUT_SESSION_ID}`,
      branding_settings: {
        background_color: "#ffffff",
        button_color: "#5a2c33",
        border_style: "rectangular",
        font_family: "raleway",
      },
    });
    if (!session.client_secret) throw new Error("The checkout could not be started. Try again.");
    return { clientSecret: session.client_secret };
  });

export type FulfillResult =
  | { status: "missing" }
  | { status: "unpaid" }
  | { status: "failed"; message: string }
  | { status: "paid"; email: string; qty: number; value: number; message?: string }
  | { status: "already"; email: string; qty: number; value: number };

function fulfillErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message.trim()) return err.message.trim();
  return "The order could not be confirmed on the server.";
}

function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

async function orderAlreadyStored(sessionId: string): Promise<boolean> {
  if (!databaseConfigured()) return false;
  try {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    const rows = await sql<{ id: string }>`select id from orders where id = ${sessionId} limit 1`;
    return rows.length > 0;
  } catch (err) {
    console.error("[fulfillCheckoutSession] order lookup failed", err);
    return false;
  }
}

async function storeOrder(
  sessionId: string,
  order: OrderInput,
  goods: number,
  delivery: number,
  total: number,
  place: string,
) {
  if (!databaseConfigured()) return;
  try {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await sql`
      insert into orders (
        id, customer_name, customer_email, address, postal, city, country,
        qty, method, goods_kr, delivery_kr, total_kr, phone
      ) values (
        ${sessionId}, ${order.name}, ${order.email}, ${order.address}, ${order.postal},
        ${order.city}, ${place}, ${order.qty}, ${order.method}, ${goods}, ${delivery}, ${total},
        ${order.phone || null}
      )
      on conflict (id) do nothing
    `;
  } catch (err) {
    console.error("[fulfillCheckoutSession] order save failed", err);
  }
}

function readOrderFromSessionMeta(meta: Record<string, string | undefined>): OrderInput | { error: string } {
  try {
    return readOrder({
      name: meta.name,
      email: meta.email,
      address: meta.address,
      postal: meta.postcode,
      city: meta.city,
      country: meta.country,
      countryCode: meta.country_code,
      qty: meta.quantity,
      method: meta.method,
      phone: meta.phone,
    });
  } catch (err) {
    return { error: fulfillErrorMessage(err) };
  }
}

/** What the customer actually paid with in Stripe's form (Card, Apple Pay or Klarna), for the order email. */
async function paidMethod(
  stripe: ReturnType<typeof stripeClient>,
  paymentIntent: unknown,
): Promise<OrderInput["method"] | null> {
  try {
    const id = typeof paymentIntent === "string" ? paymentIntent : (paymentIntent as { id?: string } | null)?.id;
    if (!id) return null;
    const intent = await stripe.paymentIntents.retrieve(id, { expand: ["payment_method"] });
    const pm = intent.payment_method;
    if (!pm || typeof pm === "string") return null;
    if (pm.type === "klarna") return "klarna";
    if (pm.type === "card") return pm.card?.wallet?.type === "apple_pay" ? "apple" : "card";
    if (pm.type === "link") return "card";
    return null;
  } catch {
    return null;
  }
}

export const fulfillCheckoutSession = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const sessionId =
      input && typeof input === "object"
        ? String((input as { sessionId?: string }).sessionId ?? "").trim()
        : "";
    return { sessionId };
  })
  .handler(async ({ data: { sessionId } }): Promise<FulfillResult> => {
    if (!sessionId) {
      return { status: "failed", message: "Missing checkout session id." };
    }
    try {
      const stripe = stripeClient();
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status !== "paid") {
        return { status: "unpaid" };
      }

      const parsed = readOrderFromSessionMeta(session.metadata ?? {});
      if ("error" in parsed) {
        return { status: "failed", message: parsed.error };
      }
      const order = { ...parsed, method: (await paidMethod(stripe, session.payment_intent)) ?? parsed.method };
      const goods = JOURNAL.price * order.qty;
      const delivery = shippingCost(order.qty, order.country) ?? 0;
      const total = goods + delivery;
      const place = placeOf(order);
      const days = shippingDays(order.country);

      if (await orderAlreadyStored(session.id)) {
        return { status: "already", email: order.email, qty: order.qty, value: total };
      }

      const shopText = orderText(order, goods, delivery);
      const receipt = receiptText(order, goods, delivery);
      let mailMessage: string | undefined;
      try {
        const { sendOrderMail } = await import("@/lib/mail.server");
        await sendOrderMail({
          customerEmail: order.email,
          customerName: order.name,
          phone: order.phone,
          address: order.address,
          postal: order.postal,
          city: order.city,
          country: place,
          qty: order.qty,
          goods,
          delivery,
          total,
          method: methods[order.method],
          days,
          receipt,
          shopText,
        });
      } catch (mailErr) {
        console.error("[fulfillCheckoutSession] receipt email failed", mailErr);
        mailMessage = fulfillErrorMessage(mailErr);
      }

      if (!mailMessage) {
        await storeOrder(session.id, order, goods, delivery, total, place);
      }

      return mailMessage
        ? { status: "paid", email: order.email, qty: order.qty, value: total, message: mailMessage }
        : { status: "paid", email: order.email, qty: order.qty, value: total };
    } catch (err) {
      console.error("[fulfillCheckoutSession]", err);
      return { status: "failed", message: fulfillErrorMessage(err) };
    }
  });

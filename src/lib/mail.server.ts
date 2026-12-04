import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createTransport } from "nodemailer";

const JOURNAL_COVER_FILE = "journal-real.jpg";

/** Local `public/` in dev; on Vercel static files are on the CDN, not in `/var/task`. */
async function journalCoverAttachment() {
  const filename = JOURNAL_COVER_FILE;
  const local = join(process.cwd(), "public", "images", filename);
  try {
    await access(local);
    const content = await readFile(local);
    return { filename, content, cid: "journal" as const };
  } catch {
    const base = (process.env.SITE_URL?.trim() || "https://www.rense.se").replace(/\/$/, "");
    const res = await fetch(`${base}/images/${filename}`);
    if (!res.ok) {
      throw new Error(`Could not load the journal image for email (${res.status}).`);
    }
    return { filename, content: Buffer.from(await res.arrayBuffer()), cid: "journal" as const };
  }
}

const FROM = "RENSÉ <hello@rense.se>";
const SHOP = "hello@rense.se";

function creds(): { host: string; user: string; pass: string } {
  const pass = process.env.ZOHO_APP_PASSWORD?.trim();
  const user = process.env.ZOHO_SMTP_USER?.trim() || SHOP;
  const host = process.env.ZOHO_SMTP_HOST?.trim() || "smtp.zoho.eu";
  if (!pass) throw new Error("ZOHO_APP_PASSWORD is not set on the server.");
  return { host, user, pass };
}

export async function sendOrderMail(input: {
  customerEmail: string;
  customerName: string;
  phone?: string;
  address: string;
  postal: string;
  city: string;
  country: string;
  qty: number;
  goods: number;
  delivery: number;
  total: number;
  method: string;
  days: string | null;
  receipt: string;
  shopText: string;
}) {
  const { host, user, pass } = creds();
  const transport = createTransport({
    host,
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  const journal = await journalCoverAttachment();
  await transport.sendMail({
    from: FROM,
    to: input.customerEmail,
    replyTo: SHOP,
    subject: "Your order is confirmed",
    text: input.receipt,
    html: orderHtml(input),
    attachments: [journal],
  });
  await transport.sendMail({
    from: FROM,
    to: SHOP,
    replyTo: input.customerEmail,
    subject: `New order — ${input.customerName}, ${input.city}`,
    text: input.shopText,
    html: shopHtml(input),
    attachments: [journal],
  });
}

export function shopHtml(input: {
  customerEmail: string;
  customerName: string;
  phone?: string;
  address: string;
  postal: string;
  city: string;
  country: string;
  qty: number;
  goods: number;
  delivery: number;
  total: number;
  method: string;
  days: string | null;
}) {
  const name = escapeHtml(input.customerName);
  const email = escapeHtml(input.customerEmail);
  const phone = input.phone ? escapeHtml(input.phone) : "";
  const address = escapeHtml(input.address);
  const place = escapeHtml(`${input.postal} ${input.city}`.trim());
  const country = escapeHtml(input.country);
  const method = escapeHtml(input.method);
  const sans = "Helvetica,Arial,sans-serif";
  const mark = "Didot,'Bodoni MT',Palatino,'Times New Roman',serif";
  const delivery = input.delivery === 0 ? "Complimentary" : `${input.delivery} kr`;
  const when = input.days ? escapeHtml(input.days) : "";
  return `<!doctype html>
<html>
<body style="margin:0;padding:0;background:#ffffff;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;">
          <tr>
            <td align="center" style="padding:48px 32px 36px;">
              <p style="margin:0;font-family:${mark};font-size:14px;letter-spacing:0.46em;color:#000000;">RENSÉ</p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 40px;font-family:${sans};font-size:14px;line-height:22px;color:#000000;">
              <p style="margin:0;">A new order has been placed.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 40px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e6e6e6;border-bottom:1px solid #e6e6e6;">
                <tr>
                  <td width="88" valign="middle" style="padding:18px 16px 18px 0;">
                    <img src="cid:journal" width="72" alt="" style="display:block;width:72px;height:auto;border:0;" />
                  </td>
                  <td valign="middle" style="padding:18px 0;font-family:${sans};font-size:14px;line-height:20px;color:#000000;">
                    Guided Healing Journal<br />Quantity ${input.qty}
                  </td>
                  <td valign="middle" align="right" style="padding:18px 0;font-family:${sans};font-size:14px;color:#000000;">${input.goods} kr</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 40px 0;font-family:${sans};font-size:14px;line-height:22px;color:#000000;">
              <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.16em;">CLIENT</p>
              <p style="margin:0;">${name}<br />${email}${phone ? `<br />${phone}` : ""}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 40px 0;font-family:${sans};font-size:14px;line-height:22px;color:#000000;">
              <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.16em;">SHIPPING ADDRESS</p>
              <p style="margin:0;">${name}<br />${address}<br />${place}<br />${country}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 40px 0;font-family:${sans};font-size:14px;line-height:22px;color:#000000;">
              <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.16em;">DELIVERY</p>
              <p style="margin:0;">${delivery}${when ? `<br />${when}` : ""}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 40px 0;font-family:${sans};font-size:14px;line-height:22px;color:#000000;">
              <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.16em;">PAYMENT</p>
              <p style="margin:0;">${method}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 40px 56px;font-family:${sans};font-size:14px;line-height:22px;color:#000000;">
              <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.16em;">TOTAL</p>
              <p style="margin:0;">${input.total} kr</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function orderHtml(input: {
  customerName: string;
  address: string;
  postal: string;
  city: string;
  country: string;
  qty: number;
  goods: number;
  delivery: number;
  total: number;
  method: string;
  days: string | null;
}) {
  const name = escapeHtml(input.customerName);
  const first = escapeHtml(input.customerName.trim().split(/\s+/)[0] || input.customerName);
  const address = escapeHtml(input.address);
  const place = escapeHtml(`${input.postal} ${input.city}`.trim());
  const country = escapeHtml(input.country);
  const sans = "Helvetica,Arial,sans-serif";
  const mark = "Didot,'Bodoni MT',Palatino,'Times New Roman',serif";
  const when = input.days ? escapeHtml(input.days) : "We will confirm the delivery time by email";
  return `<!doctype html>
<html>
<body style="margin:0;padding:0;background:#ffffff;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;">
          <tr>
            <td align="center" style="padding:56px 32px 8px;">
              <p style="margin:0;font-family:${mark};font-size:15px;letter-spacing:0.5em;color:#111111;">RENSÉ</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:28px 40px 0;font-family:${mark};font-size:32px;line-height:38px;color:#111111;">
              Thank you, ${first}.
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:16px 48px 0;font-family:${sans};font-size:15px;line-height:24px;color:#222222;">
              Your order is confirmed. The Guided Healing Journal is being prepared and will leave for you shortly.
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:36px 40px 0;">
              <img src="cid:journal" width="220" alt="Guided Healing Journal" style="display:block;width:220px;height:auto;border:0;" />
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:18px 40px 0;font-family:${sans};font-size:14px;line-height:22px;color:#111111;">
              Guided Healing Journal<br />Quantity ${input.qty}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:36px 40px 0;font-family:${sans};font-size:12px;letter-spacing:0.18em;color:#111111;">
              DELIVERING TO
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:10px 40px 0;font-family:${sans};font-size:15px;line-height:24px;color:#111111;">
              ${name}<br />${address}<br />${place}<br />${country}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:28px 40px 0;font-family:${sans};font-size:12px;letter-spacing:0.18em;color:#111111;">
              ARRIVES IN
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:10px 40px 0;font-family:${sans};font-size:15px;line-height:24px;color:#111111;">
              ${when}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:36px 48px 64px;font-family:${sans};font-size:14px;line-height:22px;color:#444444;">
              A note will follow when it is on its way.<br />hello@rense.se
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function escapeHtml(value: string) {
  const amp = String.fromCharCode(38);
  return value
    .replaceAll(amp, amp + "amp;")
    .replaceAll("<", amp + "lt;")
    .replaceAll(">", amp + "gt;");
}

function siteBase() {
  return (process.env.SITE_URL?.trim() || "https://www.rense.se").replace(/\/$/, "");
}

/** Public PostNord tracking page for a shipment ID. */
export function postnordTrackingUrl(trackingNumber: string) {
  return `https://www.postnord.se/en/our-tools/track-and-trace?shipmentId=${encodeURIComponent(trackingNumber)}`;
}

export function onTheWayHtml(input: {
  name: string;
  address: string;
  postal: string;
  city: string;
  country: string;
  days: string | null;
  qty?: number;
  trackingNumber?: string | null;
}) {
  const name = escapeHtml(input.name);
  const first = escapeHtml(input.name.trim().split(/\s+/)[0] || input.name);
  const address = escapeHtml(input.address);
  const place = escapeHtml(`${input.postal} ${input.city}`.trim());
  const country = escapeHtml(input.country);
  const when = input.days ? escapeHtml(input.days) : "To be confirmed";
  const qty = input.qty && input.qty > 0 ? input.qty : 1;
  const sans = "Helvetica,Arial,sans-serif";
  const mark = "Didot,'Bodoni MT',Palatino,'Times New Roman',serif";
  const shop = siteBase();
  const year = new Date().getFullYear();
  const tracking = input.trackingNumber?.trim() ?? "";
  const preview = tracking
    ? "Your order has been shipped. Track your delivery here."
    : "Your order has been shipped and is making its way to you.";
  const trackingBlock = tracking
    ? `
                <tr>
                  <td style="padding:22px 0 0;">
                    <div style="border-top:1px solid #e4dcec;font-size:0;line-height:0;">&nbsp;</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:20px 0 0;font-family:${sans};color:#000000;">
                    <p style="margin:0 0 10px;font-size:11px;letter-spacing:0.16em;line-height:16px;">TRACKING NUMBER · POSTNORD</p>
                    <p style="margin:0;font-family:${mark};font-size:26px;line-height:32px;letter-spacing:0.04em;">
                      <a href="${postnordTrackingUrl(tracking)}" style="color:#000000;text-decoration:none;">${escapeHtml(tracking)}</a>
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:22px 0 0;">
                    <a href="${postnordTrackingUrl(tracking)}" style="display:inline-block;padding:14px 28px;background:#000000;color:#ffffff;font-family:${sans};font-size:11px;letter-spacing:0.16em;text-decoration:none;">TRACK YOUR ORDER</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 0 0;font-family:${sans};font-size:13px;line-height:20px;color:#000000;">
                    <p style="margin:0;">Tracking updates may take up to 24 hours to appear.</p>
                  </td>
                </tr>`
    : "";
  const logo = `<p style="margin:0;font-family:${mark};font-size:14px;letter-spacing:0.46em;color:#000000;">RENSÉ</p>`;
  return `<!doctype html>
<html>
<body style="margin:0;padding:0;background:#ffffff;">
  <div style="display:none;font-size:1px;color:#ffffff;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escapeHtml(preview)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;">
          <tr>
            <td align="center" style="padding:48px 32px 28px;">
              ${logo}
            </td>
          </tr>
          <tr>
            <td style="padding:0 40px;font-family:${mark};font-size:28px;line-height:34px;color:#000000;">
              Your order is on its way.
            </td>
          </tr>
          <tr>
            <td style="padding:16px 40px 28px;font-family:${sans};font-size:14px;line-height:22px;color:#000000;">
              <p style="margin:0;">Good news, ${first}. Your order has been shipped and is making its way to you.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 40px 8px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f3eef6" style="background:#f3eef6;">
                <tr>
                  <td style="padding:28px 28px 32px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="font-family:${sans};color:#000000;">
                          <p style="margin:0 0 10px;font-size:11px;letter-spacing:0.16em;line-height:16px;">ESTIMATED DELIVERY</p>
                          <p style="margin:0;font-family:${mark};font-size:26px;line-height:32px;">${when}</p>
                        </td>
                      </tr>${trackingBlock}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px 0;font-family:${sans};font-size:11px;letter-spacing:0.16em;line-height:16px;color:#000000;">
              IN YOUR SHIPMENT
            </td>
          </tr>
          <tr>
            <td style="padding:12px 40px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e6e6e6;border-bottom:1px solid #e6e6e6;">
                <tr>
                  <td width="88" valign="middle" style="padding:18px 16px 18px 0;">
                    <img src="cid:journal" width="72" alt="" style="display:block;width:72px;height:auto;border:0;" />
                  </td>
                  <td valign="middle" style="padding:18px 0;font-family:${sans};font-size:14px;line-height:20px;color:#000000;">
                    <strong>Guided Healing Journal</strong><br />Quantity: ${qty}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 40px 0;font-family:${sans};font-size:14px;line-height:22px;color:#000000;">
              <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.16em;">DELIVERING TO</p>
              <p style="margin:0;">${name}<br />${address}<br />${place}<br />${country}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px 0;font-family:${sans};font-size:14px;line-height:22px;color:#000000;">
              <p style="margin:0 0 8px;"><strong>We're here to help.</strong></p>
              <p style="margin:0 0 8px;">If you have any questions about your delivery, our customer care team is here for you.</p>
              <p style="margin:0;"><a href="mailto:hello@rense.se" style="color:#000000;text-decoration:underline;">hello@rense.se</a></p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:40px 40px 16px;">
              ${logo}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:0 40px 12px;font-family:${sans};font-size:12px;line-height:20px;color:#000000;">
              <a href="${shop}" style="color:#000000;text-decoration:underline;">Visit our store</a>
              &nbsp;&nbsp;
              <a href="mailto:hello@rense.se" style="color:#000000;text-decoration:underline;">Customer care</a>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:0 40px 48px;font-family:${sans};font-size:12px;line-height:20px;color:#000000;">
              © ${year} RENSÉ
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOnTheWay(input: {
  customerEmail: string;
  name: string;
  address: string;
  postal: string;
  city: string;
  country: string;
  days: string | null;
  qty?: number;
  trackingNumber?: string | null;
}) {
  const { host, user, pass } = creds();
  const transport = createTransport({
    host,
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  const first = input.name.trim().split(/\s+/)[0] || input.name;
  const when = input.days ?? "To be confirmed";
  const tracking = input.trackingNumber?.trim() ?? "";
  const shop = siteBase();
  const year = new Date().getFullYear();
  const text = [
    "RENSÉ",
    "",
    "Your order is on its way.",
    "",
    `Good news, ${first}. Your order has been shipped and is making its way to you.`,
    "",
    "ESTIMATED DELIVERY",
    when,
    ...(tracking
      ? [
          "",
          "TRACKING NUMBER · POSTNORD",
          tracking,
          "Track your order:",
          postnordTrackingUrl(tracking),
          "",
          "Tracking updates may take up to 24 hours to appear.",
        ]
      : []),
    "",
    "IN YOUR SHIPMENT",
    "Guided Healing Journal",
    `Quantity: ${input.qty && input.qty > 0 ? input.qty : 1}`,
    "",
    "DELIVERING TO",
    input.name,
    input.address,
    `${input.postal} ${input.city}`.trim(),
    input.country,
    "",
    "We're here to help.",
    "If you have any questions about your delivery, our customer care team is here for you.",
    "hello@rense.se",
    "",
    "RENSÉ",
    `Visit our store: ${shop}`,
    "Customer care: hello@rense.se",
    "",
    `© ${year} RENSÉ`,
  ].join("\n");
  const journal = await journalCoverAttachment();
  await transport.sendMail({
    from: FROM,
    to: input.customerEmail,
    replyTo: SHOP,
    subject: "Your RENSÉ order is on its way",
    text,
    html: onTheWayHtml(input),
    attachments: [journal],
  });
}

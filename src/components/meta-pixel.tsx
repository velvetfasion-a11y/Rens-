const PLACEHOLDER_ID = "YOUR_PIXEL_ID";
const DEFAULT_PIXEL_ID = "1659205962354122";

/** Meta Pixel IDs are numeric. The placeholder and empty values fall back to the Rensé dataset ID. */
export function getMetaPixelId(): string | undefined {
  const fromEnv = import.meta.env.VITE_META_PIXEL_ID?.trim();
  const id = !fromEnv || fromEnv === PLACEHOLDER_ID ? DEFAULT_PIXEL_ID : fromEnv;
  if (!/^\d+$/.test(id)) return undefined;
  return id;
}

export function metaPixelBootstrapScript(pixelId: string): string {
  return [
    "!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?",
    "n.callMethod.apply(n,arguments):n.queue.push(arguments)};",
    "if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';",
    "n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];",
    "s.parentNode.insertBefore(t,s)}(window, document,'script',",
    "'https://connect.facebook.net/en_US/fbevents.js');",
    `fbq('init', '${pixelId}');`,
    "fbq('track', 'PageView');",
  ].join("");
}

/** Noscript fallback for the Meta Pixel. Renders on the page itself, not behind a login gate. */
export function MetaPixelNoscript() {
  const pixelId = getMetaPixelId();
  if (!pixelId) return null;
  return (
    <noscript>
      <img
        height={1}
        width={1}
        style={{ display: "none" }}
        src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
        alt=""
      />
    </noscript>
  );
}

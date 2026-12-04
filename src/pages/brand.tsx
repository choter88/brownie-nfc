// A provider's own look on the pages a homeowner sees (Air Concepts demo spec, section 5).

const LOGO_FILE = /^[a-z0-9][a-z0-9_-]*\.(png|svg|jpg|jpeg|webp)$/;

/** Where a provider's logo is served from, or null. The name must be a plain file in public/brand/. */
export function logoPath(logo: string | null): string | null {
  return logo && LOGO_FILE.test(logo) ? `/brand/${logo}` : null;
}

/** A link that starts a phone call, or null when there is no usable number. */
export function telLink(phone: string | null): string | null {
  const digits = (phone ?? "").replace(/[^\d+]/g, "");
  return digits.length >= 7 ? `tel:${digits}` : null;
}

/** The provider's logo, or its name as text when it has none. */
export function ProviderHeader(props: { name: string | null; logo: string | null }) {
  const src = logoPath(props.logo);
  const name = props.name ?? "Your service provider";
  return <div class="brand">{src ? <img src={src} alt={name} /> : <strong>{name}</strong>}</div>;
}

/** A large tap-to-call button that shows the number. Nothing when the provider has no phone number. */
export function CallButton(props: { phone: string | null }) {
  const href = telLink(props.phone);
  return href ? (
    <a class="button" href={href}>
      Call {props.phone}
    </a>
  ) : null;
}

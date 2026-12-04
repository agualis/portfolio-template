/**
 * The site's single source of truth.
 *
 * This is the first thing whoever starts a new site from the template fills in,
 * and ideally the only thing: the navigation, the footer, the `canonical`s, the
 * JSON-LD, the legal pages and the form all come from here. If a piece of site
 * data also shows up in a template, that's a bug — not a shortcut.
 *
 * Two practical consequences of that discipline:
 *
 * - The route check (#3) validates coverage by reading `NAV` and
 *   `EXTRA_ROUTES`, so there's no list of pages to maintain apart from the
 *   navigation.
 * - The legal pages (#8) are filled from `OWNER` and `CONTACT` instead of
 *   asking someone to retype a NIF (Spanish tax ID) in three files.
 *
 * It's imported from `astro.config.mjs`, so it has to be evaluable in Node
 * without going through Astro: no `astro:` imports and no runtime dependencies.
 *
 * Every value written here is a PLACEHOLDER. Whatever doesn't apply gets
 * deleted: the optional fields are designed to be missing, and the templates
 * cope with their absence without printing empty gaps. A practice with premises
 * has a postal address; an illustrator working from home doesn't want to
 * publish theirs, and the template shouldn't push them into it.
 */

/** A link: the bare minimum to render an `<a>` and for #3 to check the route. */
export type Link = {
  /** Visible text. It's also read aloud, so it must make sense out of context. */
  text: string;
  /** Internal path **with a trailing slash** — the site runs on `trailingSlash: "always"` (see CONTEXT.md). */
  href: string;
};

/** A main navigation entry: a link that can also expand children. */
export type NavItem = Link & {
  /** One level deep, on purpose: a three-level menu can't be navigated with a thumb. */
  children?: Link[];
};

/**
 * Canonical domain, without `www` and **without** a trailing slash.
 *
 * No slash because the real usage is `new URL(path, SITE_URL)`, and Astro
 * already normalizes it when composing `site`. The absolute URLs of the
 * sitemap, the `canonical`s and the OG tags come from here, so leaving it
 * untouched shows in production.
 */
export const SITE_URL = "https://ejemplo.com";

/**
 * The site's public identity: what it's called and what it's about.
 *
 * `name` makes up the `<title>` and the `og:site_name`; `shortName` is for
 * where the long one doesn't fit (footer, the JSON-LD `alternateName`).
 * `description` is the default `meta description` for every page that doesn't
 * bring its own, so it should be a sentence, not a slogan.
 */
export const SITE: {
  name: string;
  shortName: string;
  description: string;
  /**
   * City or area the site targets. Optional: someone who works remotely
   * doesn't have one, and then it isn't printed anywhere.
   *
   * It's **the only** city in the repo: the one in the footer's `address` and
   * the one in the JSON-LD `areaServed` (#10) both come from here. If a site
   * ever needed to tell "business city" from "premises city", that's a new
   * field with its reason written down, not a second copy of this one.
   */
  city?: string;
} = {
  name: "Nombre del sitio",
  shortName: "Nombre",
  description:
    "Una frase que diga qué se ofrece y a quién. Es la que sale en Google y al compartir el enlace.",
  // Commented out for the same reason as CONTACT's optional fields: if it's
  // left set without being filled in, the footer publishes "50001 Ciudad" as
  // soon as there's an address.
  // city: "Zaragoza",
};

/**
 * What this site is to Google: the `@type` of the JSON-LD `BaseLayout` emits.
 *
 * It's the only SEO field you have to **choose**, and it gets chosen wrong out
 * of inertia: almost every example out there uses `LocalBusiness`, because
 * almost every tutorial talks about a bar or a clinic. For an autónomo
 * (self-employed) without premises it's the wrong label, and the consequence
 * isn't cosmetic: `LocalBusiness` is a business **at a place**, so Google
 * expects a postal address and opening hours from it — and publishing their
 * home address is exactly what someone working from home doesn't want.
 *
 * - `Person` — someone offering themselves: illustrator, photographer,
 *   copywriter. The site's name is their name.
 * - `ProfessionalService` — a professional service with its own name, with or
 *   without a street-facing office: a studio, an accountancy, a practice.
 * - `LocalBusiness` — a business people **go to**: shop, centre, workshop.
 *   It's the only one of the three that is trying to show up on the map.
 *
 * It ships as `ProfessionalService` because it assumes the least: it fits
 * almost any self-employed person and doesn't promise premises that may not
 * exist.
 *
 * The last two are places in schema.org's eyes, and that's why they're the
 * only ones that accept coordinates, a map and opening hours. With `Person`
 * those fields **aren't emitted even if they're filled in** in `CONTACT` and
 * `OPENING_HOURS`: the why is in `src/structured-data.ts`.
 */
export type EntityType = "Person" | "ProfessionalService" | "LocalBusiness";
export const ENTITY_TYPE: EntityType = "ProfessionalService";

/**
 * How to get in touch. Only `email` is required.
 *
 * The rest is commented out on purpose, not empty: a placeholder someone
 * forgets to delete ends up published ("Calle Falsa 123" on a real site), and a
 * commented-out one simply doesn't exist. Uncomment what you have.
 */
export const CONTACT: {
  /** Contact mailbox. It's also where form submissions are delivered (#9). */
  email: string;
  /**
   * Phone number **as it's read**, with whatever spaces help reading it.
   * The `tel:` link isn't written by hand: `phoneHref()` composes it.
   */
  phone?: string;
  /**
   * International dialling code for that link, when `phone` doesn't already
   * include it. If missing, Spain is assumed.
   */
  countryCode?: string;
  /** Street and number. If missing, the footer prints no address block. */
  address?: string;
  /** Postal code. Without `address` it does nothing: it accompanies, it doesn't replace. */
  postalCode?: string;
  /** Link to a map. Optional and separate from `address`: some give a city but not a street door. */
  mapsUrl?: string;
  /**
   * Coordinates of the premises, for the JSON-LD `geo`.
   *
   * They're only useful if there's somewhere to go: they're what puts the
   * business on the map. Without a place `ENTITY_TYPE` they aren't emitted
   * even if filled in, because a `Person` has no coordinates (see
   * `structured-data.ts`).
   *
   * The order of the two numbers is the one you see in a Google Maps URL
   * (`.../@41.6488,-0.8891,17z`): latitude first. Swapping them throws no
   * error — it plants the business on another continent.
   */
  coords?: { lat: number; lng: number };
} = {
  email: "hola@ejemplo.com",
  // phone: "600 000 000",
  // countryCode: "+34",
  // address: "Calle de ejemplo, 1",
  // postalCode: "50001",
  // mapsUrl: "https://maps.app.goo.gl/...",
  // coords: { lat: 41.6488, lng: -0.8891 },
};

/**
 * Opening hours, for the JSON-LD `openingHoursSpecification`.
 *
 * **Empty on purpose**, which is the list equivalent of leaving an optional
 * field commented out: with no slots, nothing is emitted. Only a site with
 * premises people visit during set hours fills this in; for everyone else
 * —those who see clients by appointment or work remotely— published hours are a
 * promise nobody asked for.
 *
 * It's a list and not a single slot because the ordinary case no longer fits
 * in one: the reference project had a single flat object with `dias`, `abre`
 * and `cierra`, and with that you can't say "Monday to Friday 9 to 2 and
 * Saturday mornings". Two slots on the same day are fine too (morning and
 * afternoon, closed at midday), which is half of Spain.
 *
 * ```ts
 * export const OPENING_HOURS: OpeningHoursSlot[] = [
 *   { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "09:00", closes: "14:00" },
 *   { days: ["Saturday"], opens: "10:00", closes: "13:30" },
 * ];
 * ```
 */
export const OPENING_HOURS: OpeningHoursSlot[] = [];

/** Day of the week **in English**, which is how schema.org names it. */
export type Weekday =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

/** An opening slot: which days and between which hours. */
export type OpeningHoursSlot = {
  /**
   * The slot's days. The type is narrowed to the English names because it's
   * the mistake that actually happens: writing "Lunes" breaks nothing, and
   * Google silently discards the whole schedule.
   */
  days: Weekday[];
  /** Opening time in 24 h, `HH:MM`. */
  opens: string;
  /** Closing time in 24 h, `HH:MM`. */
  closes: string;
};

/**
 * `tel:` link derived from `CONTACT.phone`.
 *
 * The number lives in **one** place. The reference project stored the readable
 * and the dialable versions as two fields, and that's a copy of the same data
 * waiting to diverge: one gets updated, the other is forgotten, and the call
 * button dials the old number for months without anything failing.
 *
 * Returns `undefined` if there's no phone, so callers don't have to decide what
 * to do with an empty `tel:`.
 */
export function phoneHref(): string | undefined {
  if (!CONTACT.phone) return undefined;
  // Whoever writes the number with its code —"+34 600 000 000"— has already
  // said which country is being called. Prepending `countryCode` again would
  // give `+3434600000000`, which is the same silent failure this helper exists
  // to prevent: a link that doesn't dial and that nothing flags.
  const prefix = CONTACT.phone.trimStart().startsWith("+") ? "+" : (CONTACT.countryCode ?? "+34");
  // Keep only the digits: the readable format (spaces, dashes, parentheses)
  // is for the eyes, and E.164 allows none of that.
  return `tel:${prefix}${CONTACT.phone.replace(/\D/g, "")}`;
}

/**
 * Second line of the postal address: "50001 Zaragoza".
 *
 * It comes from two fields that live in different blocks —`CONTACT.postalCode`
 * and `SITE.city`— and that's why it's composed here: composing it in the
 * template is what had the same line copied in the footer and in two legal
 * pages, waiting for someone to change the format in one of the three.
 *
 * Returns `undefined` if neither is present, so callers don't have to decide
 * what to do with an empty string.
 */
export function postalLocality(): string | undefined {
  return [CONTACT.postalCode, SITE.city].filter(Boolean).join(" ") || undefined;
}

/**
 * Full address on one line: "Calle de ejemplo, 1, 50001 Zaragoza".
 *
 * It's the form the legal pages need, where the address sits inside a sentence
 * and not in a two-line block like in the footer.
 *
 * Without `address` it returns `undefined`, and that's deliberate: a postal
 * code and a city aren't an address for the purposes of the LSSI (Spain's
 * e-commerce law), so half an address isn't published in a text that claims to
 * be the owner's registered address.
 */
export function postalAddress(): string | undefined {
  if (!CONTACT.address) return undefined;
  return [CONTACT.address, postalLocality()].filter(Boolean).join(", ");
}

/**
 * Contact form transport: Web3Forms (free, no backend).
 *
 * The *access key* **is public by design**: it goes in the HTML the browser is
 * served, so there's no way to hide it. What protects it is that **it can only
 * deliver to the account it was registered with**.
 *
 * That paragraph isn't a side note: without it, the first person to see a key
 * in the HTML will treat it as a leaked secret and move it to a CI secret,
 * where it's useless — the build would inline it all the same, only now there's
 * also a secret to maintain. If it ever becomes a nuisance, what you do is
 * revoke the key in the Web3Forms dashboard, not hide it.
 *
 * It ships **without a key**, and that decides what `/contacto/` does: it
 * renders the invitation to write to the email address instead of a form that
 * would fail on every submission. A broken form that *looks* like it works is
 * worse than no form, because whoever writes thinks they've been heard and
 * nobody receives anything.
 *
 * The trick used by the rest of the optional fields in this file —leaving the
 * line commented out— doesn't work here because two pages import this constant
 * and commenting it out would break their imports. The equivalent is
 * `undefined`.
 *
 * To enable it: replace `undefined` with the key in quotes, in the form
 * `"00000000-0000-0000-0000-000000000000"`, and **keep the type annotation**.
 * Without it this constant's type changes depending on whether there's a key
 * (`undefined` or `string`), and one of the two branches of `/contacto/`
 * becomes dead code. Nothing fails at build time —measured: `astro check`
 * reports 0 errors without the annotation— and that's why the reason is
 * written here: there's nothing that will warn you it was removed.
 *
 * Signing up —creating the account and verifying the destination mailbox— is
 * in the README, section "The contact form". **Testing a real submission** and
 * checking it doesn't land in spam is separate, in "What can only be checked
 * on the published site": it isn't a configuration step, it's the only one
 * that discovers the key is fine and yet the submissions don't arrive.
 */
export const WEB3FORMS_ACCESS_KEY: string | undefined = undefined;

/**
 * The site's Cloudflare Web Analytics token: the **cookieless** analytics.
 *
 * It ships **without a token**, and then the site measures nothing and doesn't
 * request a single extra byte: it's the state the three legal pages describe as
 * written. With a token, `BaseLayout` emits the measurement snippet and the
 * cookies and privacy sections **change their text** to describe it.
 *
 * That a single constant drives both things is the point, not an
 * implementation convenience: a site that measures its audience and publishes
 * a "this site uses no audience measurement tools" is publishing a false legal
 * text. It's a failure that breaks nothing, doesn't show up in the quality gate
 * and can live for years. With a single source it can't happen: either both
 * things are there, or neither is.
 *
 * Like the Web3Forms key, **it's public by design**: it travels in the HTML,
 * because it has to be there for the measurement to work. What protects it is
 * that it can only send metrics to the site that registered it. It isn't a
 * secret, and moving it to a CI secret doesn't hide it — the build would
 * inline it all the same.
 *
 * Two things to know before pasting it here, which can't be inferred:
 *
 * - **In the dashboard you must choose manual installation** ("Enable with JS
 *   Snippet installation"). When adding a site proxied through Cloudflare,
 *   **automatic** injection comes enabled, and then Cloudflare inserts the
 *   snippet into the HTML at the edge, bypassing this repo. That measures just
 *   the same, but leaves this token redundant and **the legal pages denying a
 *   measurement that exists**, and nothing in the repo can detect it: the
 *   snippet isn't in `dist/`, it appears when served. With both enabled, every
 *   visit is also counted twice.
 * - **Keep the type annotation.** Same as with `WEB3FORMS_ACCESS_KEY`: without
 *   it the type narrows to `undefined`, the branch that emits the snippet
 *   becomes dead code and the legal pages can never talk about analytics again.
 *   Nothing fails at build time, so nothing will warn you.
 *
 * Signing up is in the README, section "Cookieless analytics". The choice of
 * service —and why the token is declared here and not only in the dashboard—
 * is in [ADR-0011](../docs/adr/0011-cookieless-analytics-is-declared-in-the-repo.md),
 * and what was learned while choosing it, including what Cloudflare does and
 * does **not** say about what it collects, in `docs/context/legal.md`.
 */
export const CLOUDFLARE_ANALYTICS_TOKEN: string | undefined = undefined;

/**
 * The site's owner for legal purposes: who is responsible, with name and NIF.
 *
 * This is what the LSSI requires and what fills the legal notice and the
 * privacy policy (#8). It isn't shown in the navigation or the footer; it's
 * here so those texts don't carry tax details typed in by hand.
 */
export const OWNER: {
  /** Legal name: the individual's name or the company's registered name. */
  name: string;
  /** Trade name, if different from the legal one. Usually `SITE.name`. */
  tradeName: string;
  /** NIF or CIF (Spanish tax ID). */
  taxId: string;
} = {
  name: "Nombre Apellido Apellido",
  tradeName: SITE.name,
  taxId: "00000000X",
};

/**
 * Public profiles. All optional: the footer renders whatever is there and
 * nothing else. The key is the network's name because the link's label comes
 * from it; adding one takes a single line.
 */
export const SOCIAL: Record<string, string | undefined> = {
  // instagram: "https://www.instagram.com/...",
  // linkedin: "https://www.linkedin.com/in/...",
};

/**
 * Main navigation: the header, the footer and #3's route coverage.
 *
 * The order is the one you see. An item with `children` expands a submenu and
 * **is still a link**: the parent leads to its own page, it isn't just a label.
 *
 * An example of one level of children, in case it's needed:
 *
 * ```ts
 * {
 *   text: "Trabajos",
 *   href: "/trabajos/",
 *   children: [
 *     { text: "Ilustración", href: "/trabajos/ilustracion/" },
 *     { text: "Cartelería", href: "/trabajos/carteleria/" },
 *   ],
 * }
 * ```
 */
export const NAV: NavItem[] = [
  { text: "Inicio", href: "/" },
  // It goes in the menu and not in `EXTRA_ROUTES` because people look for the
  // contact page, they don't stumble on it in the footer. Declaring it here is
  // also what makes `pnpm check:release` require the page to exist.
  { text: "Contacto", href: "/contacto/" },
];

/**
 * Routes the site serves that aren't in the main menu.
 *
 * They're two things at once, and that's why it's a single list: the footer
 * prints them as a secondary strip, and #3 counts them in route coverage.
 * Declaring a page here that doesn't exist yet is legitimate — the check
 * **warns, doesn't fail** (see AGENTS.md), which is exactly what's needed for
 * planning.
 *
 * The three legal pages are already declared and built: they're mandatory for
 * a Spanish self-employed person's site, and it's not a list that should be
 * easy to empty by accident. Removing one from here without deleting its page
 * doesn't half-hide it: it stops showing in the footer and, since the three
 * texts link to each other, `pnpm check` fails on an internal link to a route
 * nobody declared. That it takes effort is the point, for a route the law
 * expects to find.
 */
export const EXTRA_ROUTES: Link[] = [
  { text: "Aviso legal", href: "/aviso-legal/" },
  { text: "Privacidad", href: "/privacidad/" },
  { text: "Cookies", href: "/cookies/" },
];

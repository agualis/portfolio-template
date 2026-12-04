/**
 * The site's JSON-LD: the record that tells Google what this is.
 *
 * It lives here and not in `BaseLayout.astro` because it's logic with rules
 * —which fields each entity type accepts, what gets left out when a piece of
 * data is missing— and in the template it ended up as thirty lines of object
 * literal between the `<head>` tags. The layout just prints what this returns.
 *
 * ## The two rules that make this work for any site
 *
 * **A single `@id`, the same on every page.** It's what tells Google that the
 * twenty pages are about **one** business and not twenty. If it's omitted —or
 * composed from each page's URL, which is the easy slip— as many entities as
 * pages get published, and none of them accumulates the authority of the
 * others. It isn't an implementation detail: it's why this is a site-level
 * function and not a page-level one.
 *
 * **A field that isn't known isn't emitted.** A JSON-LD with empty fields is
 * worse than none: `"telephone": ""` doesn't mean "I have no phone", it's a
 * badly given answer, and validators flag it. The mechanism is
 * `JSON.stringify`, which **drops `undefined` properties** — so loose fields
 * are assigned directly and disappear on their own. What can't be left to that
 * are nested objects and lists: `{ streetAddress: undefined }` survives as
 * `{}`, and `[undefined]` as `[null]`. Those are built separately and omitted
 * whole, which is what `addressSchema()` and the filters further down do.
 */
import { CONTACT, ENTITY_TYPE, OPENING_HOURS, SITE, SITE_URL, SOCIAL, phoneHref } from "./config";

/**
 * Whether the chosen type is a **place** in schema.org's eyes.
 *
 * `Person` isn't, and that's the reason this exists: coordinates, map, opening
 * hours and service area are properties of a physical place or of an
 * organization, not of a person. Emitting them for a `Person` gives no visible
 * error —Google ignores what doesn't fit— but it publishes a record that
 * asserts things its type doesn't allow, and that's exactly what a validator
 * complains about.
 *
 * So they're filtered out **even if they're filled in** in `CONTACT` and
 * `OPENING_HOURS`. It's deliberate and it's the real-world case: whoever
 * switches `ENTITY_TYPE` to `Person` after filling in the config has no reason
 * to remember to go and empty three fields that no longer apply.
 */
const isPlace = ENTITY_TYPE !== "Person";

/**
 * The `PostalAddress`, or `undefined` if there's no street.
 *
 * It requires `address` and doesn't settle for the postal code and city for
 * the same reason as `postalAddress()` in the config: half an address isn't an
 * address.
 *
 * **It's the only place field that doesn't go through `isPlace`**, and the
 * exception has two halves. The schema.org one: `address` is one of the few
 * place properties a `Person` does accept, so filtering it wouldn't fix any
 * invalid record. And the one that really decides: the address **is already
 * published** in the footer and the legal pages as soon as `CONTACT.address`
 * is filled in (`Footer.astro`), so leaving it out here wouldn't protect
 * anything — it would be hiding from Google something that's visible on every
 * page. The decision not to publish the address is made where it can be made:
 * by leaving that field empty, which is how it ships.
 */
function addressSchema() {
  if (!CONTACT.address) return undefined;
  return {
    "@type": "PostalAddress",
    streetAddress: CONTACT.address,
    postalCode: CONTACT.postalCode,
    addressLocality: SITE.city,
    // The country isn't in the config because the template is for Spanish
    // self-employed people (that's the legal layer's decision, in
    // docs/context/legal.md). A site in another country changes this line, and
    // then its legal pages too.
    addressCountry: "ES",
  };
}

/**
 * The opening hours in the shape schema.org expects.
 *
 * It's the only place `OPENING_HOURS` is read, and it returns `undefined` —not
 * `[]`— because an empty list **does survive** `JSON.stringify` and would be
 * published as `"openingHoursSpecification": []`, which asserts the business
 * doesn't open on any day. See the header: with lists the `undefined` trick
 * isn't enough.
 */
function openingHours() {
  if (!isPlace || OPENING_HOURS.length === 0) return undefined;
  return OPENING_HOURS.map((slot) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: slot.days,
    opens: slot.opens,
    closes: slot.closes,
  }));
}

/**
 * The public profiles, for `sameAs`.
 *
 * The filter isn't defensive: `SOCIAL` is a `Record` whose values can be
 * `undefined` because the networks ship commented out, and a half-filled one
 * would come out as `"sameAs": [null]`. And the empty list becomes `undefined`
 * for the same reason as in `openingHours()`.
 */
function profiles() {
  const urls = Object.values(SOCIAL).filter((url): url is string => Boolean(url));
  return urls.length > 0 ? urls : undefined;
}

/**
 * The JSON-LD ready to print inside a `<script type="application/ld+json">`.
 *
 * It returns a string and not the object on purpose: escaping `<` is part of
 * emitting it safely, and leaving that to whoever prints it leaves open the one
 * hole this has. A `<` inside a value —the `</script>` of some text pasted
 * into `SITE.description`— would close the tag early and the rest of the JSON
 * would be parsed as HTML.
 *
 * @param image Absolute URL of the record's image (the same as the Open
 * Graph one). Without it the field isn't emitted, like the rest.
 */
export function structuredData(image?: string): string {
  const entity = {
    "@context": "https://schema.org",
    "@type": ENTITY_TYPE,
    // Absolute and constant: see the header. The `#entidad` fragment tells it
    // apart from the home page URL, which is a page and not the business.
    "@id": `${SITE_URL}/#entidad`,
    name: SITE.name,
    // Only if it really is a different name. Repeating it tells Google the
    // business is also known as... exactly the same thing.
    alternateName: SITE.shortName === SITE.name ? undefined : SITE.shortName,
    description: SITE.description,
    url: `${SITE_URL}/`,
    image,
    email: CONTACT.email,
    // In E.164, which is what schema.org asks for: the `tel:` already
    // normalizes it, and that way the number still lives in one place in the
    // config.
    telephone: phoneHref()?.replace(/^tel:/, ""),
    address: addressSchema(),
    geo:
      isPlace && CONTACT.coords
        ? {
            "@type": "GeoCoordinates",
            latitude: CONTACT.coords.lat,
            longitude: CONTACT.coords.lng,
          }
        : undefined,
    hasMap: isPlace ? CONTACT.mapsUrl : undefined,
    openingHoursSpecification: openingHours(),
    // The area served. It goes with `isPlace` because `areaServed` isn't a
    // `Person` property in schema.org either, even though it's exactly the
    // field a person without premises would want to state ("I work in
    // Zaragoza"). For that, a `Person` has `description`, which is free text.
    areaServed: isPlace && SITE.city ? { "@type": "City", name: SITE.city } : undefined,
    sameAs: profiles(),
  };

  return JSON.stringify(entity).replace(/</g, "\\u003c");
}

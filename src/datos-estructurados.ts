/**
 * El JSON-LD del sitio: la ficha que le dice a Google qué es esto.
 *
 * Vive aquí y no en `BaseLayout.astro` porque es lógica con reglas —qué campos
 * admite cada tipo de entidad, qué se calla cuando falta un dato— y en la
 * plantilla quedaba como treinta líneas de objeto literal entre las etiquetas
 * del `<head>`. El layout solo imprime lo que esto devuelva.
 *
 * ## Las dos reglas que hacen que esto valga para cualquier web
 *
 * **Un solo `@id`, el mismo en todas las páginas.** Es lo que le dice a Google
 * que las veinte páginas hablan de **un** negocio y no de veinte. Si se omite
 * —o si se compone con la URL de cada página, que es el descuido fácil— se
 * publican tantas entidades como páginas, y ninguna acumula la autoridad de las
 * demás. No es un detalle de implementación: es el motivo de que esto sea una
 * función del sitio y no de la página.
 *
 * **Un campo que no se sabe no se emite.** Un JSON-LD con campos vacíos es peor
 * que no tenerlo: `"telephone": ""` no es «no tengo teléfono», es una respuesta
 * mal dada, y los validadores la marcan. El mecanismo es `JSON.stringify`, que
 * **descarta las propiedades `undefined`** — así que los campos sueltos se
 * asignan directamente y desaparecen solos. Lo que no se puede dejar a eso son
 * los objetos y las listas anidados: `{ streetAddress: undefined }` sobrevive
 * como `{}`, y `[undefined]` como `[null]`. Esos se construyen aparte y se
 * omiten enteros, que es lo que hacen `direccionPostal()` y los filtros de más
 * abajo.
 */
import { CONTACTO, HORARIO, REDES, SITE, SITE_URL, TIPO_ENTIDAD, hrefTelefono } from "./config";

/**
 * Si el tipo elegido es un **lugar** a ojos de schema.org.
 *
 * `Person` no lo es, y ahí está la razón de que esto exista: coordenadas, mapa,
 * horario de apertura y zona de servicio son propiedades de un sitio físico o
 * de una organización, no de una persona. Emitírselas a una `Person` no da un
 * error visible —Google ignora lo que no encaja— pero publica una ficha que
 * afirma cosas que su tipo no admite, y eso es exactamente lo que un validador
 * reprocha.
 *
 * Así que se filtran **aunque estén rellenas** en `CONTACTO` y `HORARIO`. Es
 * deliberado y es el caso real: quien cambia `TIPO_ENTIDAD` a `Person` después
 * de haber rellenado el config no tiene por qué acordarse de ir a vaciar tres
 * campos que ya no aplican.
 */
const esLugar = TIPO_ENTIDAD !== "Person";

/**
 * El `PostalAddress`, o `undefined` si no hay calle.
 *
 * Pide `direccion` y no se conforma con el CP y la ciudad por la misma razón
 * que `domicilioPostal()` en el config: media dirección no es una dirección.
 *
 * **Es el único campo de lugar que no pasa por `esLugar`**, y la excepción
 * tiene dos mitades. La de schema.org: `address` es de las pocas propiedades de
 * sitio que una `Person` sí admite, así que filtrarla no arreglaría ninguna
 * ficha inválida. Y la que de verdad decide: la dirección **ya está publicada**
 * en el pie y en los legales en cuanto se rellena `CONTACTO.direccion`
 * (`Footer.astro`), así que callarla aquí no protegería nada — sería esconder
 * de Google un dato que está a la vista en todas las páginas. La decisión de no
 * publicar el domicilio se toma donde se puede tomar: dejando ese campo sin
 * rellenar, que es como viene.
 */
function direccionPostal() {
  if (!CONTACTO.direccion) return undefined;
  return {
    "@type": "PostalAddress",
    streetAddress: CONTACTO.direccion,
    postalCode: CONTACTO.cp,
    addressLocality: SITE.ciudad,
    // El país no está en el config porque la plantilla es para autónomos
    // españoles (es la decisión de la capa legal, en docs/contexto/legales.md).
    // Una web de otro país cambia esta línea, y entonces también sus legales.
    addressCountry: "ES",
  };
}

/**
 * Los horarios en la forma que espera schema.org.
 *
 * Es el único sitio donde `HORARIO` se lee, y devuelve `undefined` —no `[]`—
 * porque una lista vacía **sí sobrevive** a `JSON.stringify` y se publicaría
 * como `"openingHoursSpecification": []`, que es afirmar que el negocio no abre
 * ningún día. Ver la cabecera: con las listas no basta el truco de `undefined`.
 */
function horarios() {
  if (!esLugar || HORARIO.length === 0) return undefined;
  return HORARIO.map((tramo) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: tramo.dias,
    opens: tramo.abre,
    closes: tramo.cierra,
  }));
}

/**
 * Los perfiles públicos, para el `sameAs`.
 *
 * El filtro no es defensivo: `REDES` es un `Record` cuyos valores pueden ser
 * `undefined` porque las redes se entregan comentadas, y una red a medio
 * rellenar saldría como `"sameAs": [null]`. Y la lista vacía se convierte en
 * `undefined` por lo mismo que en `horarios()`.
 */
function perfiles() {
  const urls = Object.values(REDES).filter((url): url is string => Boolean(url));
  return urls.length > 0 ? urls : undefined;
}

/**
 * El JSON-LD listo para imprimir dentro de un `<script type="application/ld+json">`.
 *
 * Devuelve una cadena y no el objeto a propósito: el escapado de `<` es parte
 * de emitirlo con seguridad, y dejarlo en manos de quien lo imprima es dejar
 * abierto el único agujero que esto tiene. Un `<` dentro de un valor —el
 * `</script>` de un texto pegado en `SITE.descripcion`— cerraría la etiqueta
 * antes de tiempo y el resto del JSON se interpretaría como HTML.
 *
 * @param imagen URL absoluta de la imagen de la ficha (la misma del Open
 * Graph). Sin ella el campo no se emite, igual que los demás.
 */
export function datosEstructurados(imagen?: string): string {
  const entidad = {
    "@context": "https://schema.org",
    "@type": TIPO_ENTIDAD,
    // Absoluto y constante: ver la cabecera. El fragmento `#entidad` lo
    // distingue de la URL de la portada, que es una página y no el negocio.
    "@id": `${SITE_URL}/#entidad`,
    name: SITE.nombre,
    // Solo si de verdad es otro nombre. Repetirlo le dice a Google que el
    // negocio se conoce también por... exactamente lo mismo.
    alternateName: SITE.nombreCorto === SITE.nombre ? undefined : SITE.nombreCorto,
    description: SITE.descripcion,
    url: `${SITE_URL}/`,
    image: imagen,
    email: CONTACTO.email,
    // En E.164, que es lo que pide schema.org: el `tel:` ya lo normaliza, y así
    // el número sigue viviendo en un solo sitio del config.
    telephone: hrefTelefono()?.replace(/^tel:/, ""),
    address: direccionPostal(),
    geo:
      esLugar && CONTACTO.coords
        ? {
            "@type": "GeoCoordinates",
            latitude: CONTACTO.coords.lat,
            longitude: CONTACTO.coords.lng,
          }
        : undefined,
    hasMap: esLugar ? CONTACTO.mapsUrl : undefined,
    openingHoursSpecification: horarios(),
    // La zona que se atiende. Va con `esLugar` porque `areaServed` tampoco es
    // una propiedad de `Person` en schema.org, aunque sea justo el campo que
    // una persona sin local querría decir («trabajo en Zaragoza»). Para eso,
    // una `Person` tiene la `description`, que es texto libre.
    areaServed: esLugar && SITE.ciudad ? { "@type": "City", name: SITE.ciudad } : undefined,
    sameAs: perfiles(),
  };

  return JSON.stringify(entidad).replace(/</g, "\\u003c");
}

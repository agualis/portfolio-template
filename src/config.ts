/**
 * Fuente única de verdad del sitio.
 *
 * Esto es lo primero que rellena quien estrena la plantilla, y a ser posible lo
 * único: de aquí salen la navegación, el pie, los `canonical`, el JSON-LD, las
 * páginas legales y el formulario. Si un dato del sitio aparece también en una
 * plantilla, es un bug — no un atajo.
 *
 * Dos consecuencias prácticas de esa disciplina:
 *
 * - El chequeo de rutas (#3) valida la cobertura leyendo `NAV` y `RUTAS_EXTRA`,
 *   así que no hay una lista de páginas que mantener aparte de la navegación.
 * - Los legales (#8) se rellenan con `TITULAR` y `CONTACTO` en vez de pedir que
 *   alguien reescriba un NIF en tres ficheros.
 *
 * Se importa desde `astro.config.mjs`, así que tiene que poder evaluarse en
 * Node sin pasar por Astro: nada de `astro:` ni de dependencias del runtime.
 *
 * Todos los valores que vienen escritos son MARCADORES DE POSICIÓN. Lo que no
 * aplique se borra: los campos opcionales están pensados para faltar, y las
 * plantillas aguantan su ausencia sin imprimir huecos vacíos. Un centro con
 * local tiene dirección postal; un ilustrador que trabaja desde casa no quiere
 * publicar la suya, y la plantilla no debe empujarle a ello.
 */

/** Un enlace: lo mínimo para pintar un `<a>` y para que #3 compruebe la ruta. */
export type Enlace = {
  /** Texto visible. Se lee también en voz alta, así que que se entienda fuera de contexto. */
  texto: string;
  /** Ruta interna **con barra final** — el sitio va en `trailingSlash: "always"` (ver CONTEXT.md). */
  href: string;
};

/** Entrada de la navegación principal: un enlace que además puede desplegar hijos. */
export type ItemNav = Enlace & {
  /** Un solo nivel de profundidad, a propósito: un menú de tres niveles no se navega con el pulgar. */
  hijos?: Enlace[];
};

/**
 * Dominio canónico, sin `www` y **sin** barra final.
 *
 * Sin barra porque el uso real es `new URL(ruta, SITE_URL)`, y Astro ya la
 * normaliza al componer `site`. De aquí salen las URLs absolutas del sitemap,
 * los `canonical` y el OG, de modo que dejarlo sin tocar se nota en producción.
 */
export const SITE_URL = "https://ejemplo.com";

/**
 * Identidad pública del sitio: cómo se llama y de qué va.
 *
 * `nombre` compone el `<title>` y el `og:site_name`; `nombreCorto` es para
 * donde el largo no cabe (pie, `alternateName` del JSON-LD). `descripcion` es
 * la `meta description` por defecto de todas las páginas que no traigan una
 * propia, así que conviene que sea una frase, no un eslogan.
 */
export const SITE: {
  nombre: string;
  nombreCorto: string;
  descripcion: string;
  /**
   * Ciudad o zona a la que se dirige el sitio. Opcional: alguien que trabaja en
   * remoto no la tiene, y entonces no se imprime en ningún sitio.
   *
   * Es **la única** ciudad del repo: la del `address` del pie y la del
   * `areaServed` del JSON-LD (#10) salen de aquí. Si una web necesitara algún
   * día distinguir «ciudad del negocio» de «ciudad del local», eso es un campo
   * nuevo con su razón escrita, no una segunda copia de este.
   */
  ciudad?: string;
} = {
  nombre: "Nombre del sitio",
  nombreCorto: "Nombre",
  descripcion:
    "Una frase que diga qué se ofrece y a quién. Es la que sale en Google y al compartir el enlace.",
  // Comentada por lo mismo que los opcionales de CONTACTO: si se queda puesta
  // sin rellenar, el pie publica «50001 Ciudad» en cuanto haya dirección.
  // ciudad: "Zaragoza",
};

/**
 * Cómo contactar. Solo `email` es obligatorio.
 *
 * El resto va comentado a propósito, no vacío: un marcador de posición que se
 * olvida de borrar acaba publicado («Calle Falsa 123» en una web real), y uno
 * comentado simplemente no existe. Descomenta lo que tengas.
 */
export const CONTACTO: {
  /** Buzón de contacto. Es también donde entregan las fichas del formulario (#9). */
  email: string;
  /**
   * Teléfono **tal y como se lee**, con los espacios que ayuden a leerlo.
   * El enlace `tel:` no se escribe a mano: lo compone `hrefTelefono()`.
   */
  telefono?: string;
  /**
   * Prefijo internacional para ese enlace, cuando `telefono` no lo lleva ya
   * escrito. Si falta, se asume España.
   */
  prefijoPais?: string;
  /** Calle y número. Si falta, el pie no imprime bloque de dirección. */
  direccion?: string;
  /** Código postal. Sin `direccion` no pinta nada: acompaña, no sustituye. */
  cp?: string;
  /** Enlace a un mapa. Opcional y aparte de `direccion`: hay quien da ciudad pero no portal. */
  mapsUrl?: string;
  /*
   * NO están, a propósito: `horario` y `coords`.
   *
   * El #4 pedía que dejaran de ser obligatorios, y su único consumidor es el
   * JSON-LD de `LocalBusiness` (`openingHoursSpecification` y `geo`), que
   * **vuelve parametrizado en el #10**. Declararlos ahora sería un campo que
   * nadie lee: el peor tipo de configuración, la que parece activa y no lo está
   * (el mismo caso que `image.responsiveStyles`, en CONTEXT.md).
   *
   * Los añade el #10 cuando tenga quien los use, y con la misma regla que el
   * resto de este bloque: opcionales, y que su ausencia no imprima nada.
   */
} = {
  email: "hola@ejemplo.com",
  // telefono: "600 000 000",
  // prefijoPais: "+34",
  // direccion: "Calle de ejemplo, 1",
  // cp: "50001",
  // mapsUrl: "https://maps.app.goo.gl/...",
};

/**
 * Enlace `tel:` derivado de `CONTACTO.telefono`.
 *
 * El número vive en **un** sitio. La referencia guardaba la versión legible y
 * la marcable como dos campos, y eso es una copia del mismo dato esperando a
 * divergir: se actualiza una y se olvida la otra, y el botón de llamar marca el
 * número viejo durante meses sin que nada falle.
 *
 * Devuelve `undefined` si no hay teléfono, para que quien lo use no tenga que
 * decidir qué hacer con un `tel:` vacío.
 */
export function hrefTelefono(): string | undefined {
  if (!CONTACTO.telefono) return undefined;
  // Quien escribe el número con prefijo —«+34 600 000 000»— ya ha dicho a qué
  // país se llama. Anteponerle `prefijoPais` otra vez daría `+3434600000000`,
  // que es el mismo fallo silencioso que este ayudante existe para evitar: un
  // enlace que no marca y que nada señala.
  const prefijo = CONTACTO.telefono.trimStart().startsWith("+")
    ? "+"
    : (CONTACTO.prefijoPais ?? "+34");
  // Se queda solo con los dígitos: el formato legible (espacios, guiones,
  // paréntesis) es para los ojos, y E.164 no admite nada de eso.
  return `tel:${prefijo}${CONTACTO.telefono.replace(/\D/g, "")}`;
}

/**
 * Segunda línea de la dirección postal: «50001 Zaragoza».
 *
 * Sale de dos campos que viven en bloques distintos —`CONTACTO.cp` y
 * `SITE.ciudad`— y por eso se compone aquí: componerla en la plantilla era lo
 * que tenía la misma línea copiada en el pie y en los dos legales, esperando a
 * que alguien cambiara el formato en uno de los tres.
 *
 * Devuelve `undefined` si no hay ninguno de los dos, para que quien la use no
 * tenga que decidir qué hacer con una cadena vacía.
 */
export function localidadPostal(): string | undefined {
  return [CONTACTO.cp, SITE.ciudad].filter(Boolean).join(" ") || undefined;
}

/**
 * Domicilio completo en una línea: «Calle de ejemplo, 1, 50001 Zaragoza».
 *
 * Es la forma que piden los legales, donde el domicilio va dentro de una frase
 * y no en un bloque de dos renglones como en el pie.
 *
 * Sin `direccion` devuelve `undefined`, y eso es deliberado: un CP y una ciudad
 * no son un domicilio a efectos de la LSSI, así que no se publica media
 * dirección en un texto que dice ser el domicilio del titular.
 */
export function domicilioPostal(): string | undefined {
  if (!CONTACTO.direccion) return undefined;
  return [CONTACTO.direccion, localidadPostal()].filter(Boolean).join(", ");
}

/**
 * Transporte del formulario de contacto: Web3Forms (gratis, sin backend).
 *
 * La *access key* **es pública por diseño**: va en el HTML que sirve el
 * navegador, así que no hay forma de esconderla. Lo que la protege es que
 * **solo puede entregar en la cuenta con la que se dio de alta**.
 *
 * Ese párrafo no es una nota al margen: sin él, el primero que vea una clave
 * en el HTML la va a tratar como un secreto filtrado y la va a mover a un
 * secreto de CI, donde no sirve de nada — el build la inlinearía igual, solo
 * que ahora además hay que mantener un secreto. Si llega a estorbar, lo que se
 * revoca es la clave en el panel de Web3Forms, no se esconde.
 *
 * Nace **sin clave**, y eso decide lo que hace `/contacto/`: pinta la
 * invitación a escribir al correo en vez de un formulario que fallaría en cada
 * envío. Un formulario roto que *parece* funcionar es peor que no tener
 * formulario, porque quien escribe se cree atendido y nadie recibe nada.
 *
 * Aquí no se puede usar el truco del resto de los opcionales de este fichero
 * —dejar la línea comentada— porque esta constante la importan dos páginas y
 * comentarla rompería sus imports. El equivalente es `undefined`.
 *
 * Para activarla: sustituye `undefined` por la clave entre comillas, con la
 * forma `"00000000-0000-0000-0000-000000000000"`, y **deja la anotación de
 * tipo**. Sin ella el tipo de esta constante cambia según haya clave o no
 * (`undefined` o `string`), y una de las dos ramas de `/contacto/` pasa a ser
 * código muerto. Nada falla al construir —medido: `astro check` da 0 errores
 * sin la anotación—, y por eso la razón se escribe aquí: no hay nada que vaya
 * a avisar de que se ha quitado.
 *
 * El alta —crear la cuenta, verificar el buzón de destino y **probar un envío
 * real** comprobando que no cae en spam— está en el README, sección «El
 * formulario de contacto».
 */
export const WEB3FORMS_ACCESS_KEY: string | undefined = undefined;

/**
 * Titular del sitio a efectos legales: quién responde, con nombre y NIF.
 *
 * Esto es lo que exige la LSSI y lo que rellena el aviso legal y la política de
 * privacidad (#8). No se muestra en la navegación ni en el pie; está aquí para
 * que esos textos no lleven datos fiscales incrustados a mano.
 */
export const TITULAR: {
  /** Nombre fiscal: el de la persona física o la razón social. */
  nombre: string;
  /** Nombre comercial, si difiere del fiscal. Suele ser `SITE.nombre`. */
  nombreComercial: string;
  /** NIF o CIF. */
  nif: string;
} = {
  nombre: "Nombre Apellido Apellido",
  nombreComercial: SITE.nombre,
  nif: "00000000X",
};

/**
 * Perfiles públicos. Todos opcionales: se pinta en el pie lo que haya y nada
 * más. La clave es el nombre de la red porque de ahí sale la etiqueta del
 * enlace; para añadir una, basta una línea.
 */
export const REDES: Record<string, string | undefined> = {
  // instagram: "https://www.instagram.com/...",
  // linkedin: "https://www.linkedin.com/in/...",
};

/**
 * Navegación principal: la cabecera, el pie y la cobertura de rutas de #3.
 *
 * El orden es el que se ve. Un item con `hijos` despliega un submenú y **sigue
 * siendo un enlace**: el padre lleva a su propia página, no es solo un rótulo.
 *
 * Ejemplo de un nivel de hijos, por si hace falta:
 *
 * ```ts
 * {
 *   texto: "Trabajos",
 *   href: "/trabajos/",
 *   hijos: [
 *     { texto: "Ilustración", href: "/trabajos/ilustracion/" },
 *     { texto: "Cartelería", href: "/trabajos/carteleria/" },
 *   ],
 * }
 * ```
 */
export const NAV: ItemNav[] = [
  { texto: "Inicio", href: "/" },
  // Va en el menú y no en `RUTAS_EXTRA` porque el contacto se busca, no se
  // encuentra por casualidad en el pie. Declararla aquí es además lo que hace
  // que `pnpm check:release` exija que la página exista.
  { texto: "Contacto", href: "/contacto/" },
];

/**
 * Rutas que el sitio sirve pero que no van en el menú principal.
 *
 * Son dos cosas a la vez, y por eso es una sola lista: el pie las imprime como
 * franja secundaria, y #3 las cuenta en la cobertura de rutas. Declarar aquí
 * una página que aún no existe es legítimo — el chequeo **avisa, no rompe**
 * (ver AGENTS.md), que es justo lo que hace falta para planificar.
 *
 * Los tres legales ya están declarados y construidos: son obligatorios para una
 * web de autónomo español y no es una lista que convenga poder vaciar por
 * descuido. Quitar una de aquí sin borrar su página no la esconde a medias:
 * deja de salir en el pie y, como los tres textos se citan entre sí, `pnpm
 * check` falla por enlace interno a una ruta que nadie ha declarado. Que cueste
 * es el punto, en una ruta que la ley espera encontrar.
 */
export const RUTAS_EXTRA: Enlace[] = [
  { texto: "Aviso legal", href: "/aviso-legal/" },
  { texto: "Privacidad", href: "/privacidad/" },
  { texto: "Cookies", href: "/cookies/" },
];

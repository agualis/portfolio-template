# portfolio-template

Plantilla de arranque para webs estáticas de escaparate (portfolios, webs de
autónomo, folletos informativos sin CMS ni backend). Extraída de
[`pasito-web`](https://github.com/agualis/pasito-web), que es el primer sitio
real construido con este stack.

> **Estado: semilla.** El repo tiene ya su capa de orientación para agentes
> ([`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md)) y la lista de tickets en
> los *issues*. El espinazo se implementa ticket a ticket.
>
> Si vas a trabajar aquí, **empieza por [`AGENTS.md`](AGENTS.md)**: dice dónde
> está el proyecto del que se extrae todo y cómo abrir la sesión.

## Qué pretende ser

El **espinazo de infraestructura** de una web estática, no un tema ni un diseño:

- Astro 7 estático + pnpm.
- Una puerta de calidad determinista (`pnpm check`) que falla ante enlaces
  internos rotos y rutas de navegación sin página.
- Despliegue en Cloudflare Workers static assets con un push a `main`.
- La capa de harness para agentes (`AGENTS.md`, `CONTEXT.md`, `docs/adr/`).
- La capa legal y de contacto para autónomos en España: aviso legal,
  privacidad, cookies, consentimiento RGPD y formulario sin backend.

## Qué deliberadamente NO es

- **No trae modelo de contenido.** Las colecciones de `pasito-web` (`terapias`,
  `grupos`, con sus enums de color y sus modos de lectura) están talladas a
  medida de ese proyecto. Cada web define las suyas.
- **No trae diseño ni paleta.** Solo un layout mínimo y legible.
- **No es un `create-*` ni un paquete publicado.** Es un *template repository*
  de GitHub: se usa con "Use this template" y un ritual de arranque documentado.

## Decisiones de partida

| Decisión | Valor | Por qué |
|---|---|---|
| Versión de Astro | **7.x** | Pasito nació en Astro 5; arrancar en 5 sería nacer dos *majors* por detrás y que la deuda la pague la primera web que use la plantilla. |
| Alcance inicial | **Solo espinazo** | Una plantilla sacada de un único proyecto es una conjetura. Se estrena de inmediato con una web real y lo que esa web necesite de verdad vuelve aquí. |
| Capa legal y formulario | **Incluida** | Es lo más reutilizable que tiene pasito y toda web de autónomo español la necesita igual. |
| Tracker de tickets | **GitHub issues** | A diferencia de pasito, que los lleva en markdown local bajo `.scratch/`. `docs/agents/issue-tracker.md` tiene que reflejarlo. |

El *por qué* de cada decisión estructural irá quedando en `docs/adr/` a medida
que se implemente.

## Orden de trabajo

Los tickets viven en los [issues](https://github.com/agualis/portfolio-template/issues).
Las dependencias están dentro de cada uno; este es el camino corto:

```
#13 AGENTS.md + CLAUDE.md ── hecho: el repo ya se explica a sí mismo
 │
#1 esqueleto Astro 7 ── hecho: Astro 7.4.14 sobre Node 24
 ├─ #4 config.ts + layout ──┬─ #3 check.mjs ──┐
 │                          ├─ #8 legales     │
 │                          ├─ #9 formulario  │
 │                          └─ #10 SEO        │
 ├─ #2 oxlint + tipos ───────────────────────┤
 └─ #5 Cloudflare ──────────────────────────┬┘
                                            └─ #6 CI
#7 harness IA      → en paralelo, desde el principio
#12 ADRs semilla   → al final de #1 y #5
#11 ritual de arranque → el último
```

`#2`, `#11` y `#13` son trabajo nuevo: no existen en `pasito-web`. El resto es
extracción, y cada issue dice de qué fichero sale.

El `#2` está **hecho**: `pnpm check` ya existe y encadena lint, formato, tipos y
build sobre oxlint, oxfmt y `astro check` —el reparto, con el hueco que deja,
está en [`AGENTS.md`](AGENTS.md#la-puerta-de-calidad) y el porqué en
[ADR-0002](docs/adr/0002-puerta-estatica-sobre-oxc.md)—. Lo que le falta por
enchufar es el chequeo sobre `dist/`, que trae el `#3`.

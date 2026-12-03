# Documentación de dominio

Cómo deben consumir los skills de ingeniería la documentación de dominio de este
repo al explorar el código.

## Antes de explorar, lee esto

- **[`CONTEXT.md`](../../CONTEXT.md)** en la raíz. Aquí **no** es la memoria: es
  un **índice** que apunta a un fichero por tema bajo
  [`docs/contexto/`](../contexto/). Abre el índice y de ahí **solo el tema que te
  toque**; el porqué de leerlo a trozos y la cuenta de lo que cuesta entero están
  en el propio índice.
- **[`docs/adr/`](../adr/)**: los ADR que toquen el área en la que vas a
  trabajar. `CONTEXT.md` enlaza los que hay al final.

Si alguno de estos ficheros no existe, **procede en silencio**. No señales su
ausencia y no propongas crearlos por adelantado. Es importante aquí: esto es una
plantilla, y una web recién estrenada a partir de ella empieza sin memoria
técnica y sin decisiones. Un agente que abra la sesión pidiendo documentación de
un proyecto que todavía no existe no está ayudando. El skill
`/domain-modeling` los crea **de forma diferida**, cuando de verdad se resuelve
un término o se toma una decisión.

## La estructura de ficheros

Un solo contexto (este repo):

```
/
├── CONTEXT.md            ← índice: tema → fichero
├── docs/
│   ├── contexto/         ← la memoria técnica, un fichero por tema
│   │   └── <tema>.md
│   └── adr/              ← las decisiones estructurales
│       └── NNNN-<decisión>.md
└── src/
```

Si algún día el repo creciera a varios contextos, lo que aparecería es un
`CONTEXT-MAP.md` en la raíz apuntando a un `CONTEXT.md` por contexto, y ADR con
alcance de contexto bajo `src/<contexto>/docs/adr/`. **Hoy no es el caso**: no
busques ninguna de las dos cosas.

## Usa el vocabulario del repo

Cuando tu salida nombre un concepto del dominio —el título de un issue, una
propuesta de refactor, una hipótesis, el nombre de un test—, usa el término tal
como lo define `CONTEXT.md` o el fichero de su tema. No derives a sinónimos: en
este repo hay términos con un significado estrecho y deliberado —la *puerta de
calidad*, el *chequeo sobre `dist/`*, la *fuente única de verdad*, el *seam* de
la puerta— y cambiarlos por un parecido pierde justo la distinción que llevó a
nombrarlos.

Si el concepto que necesitas no está escrito en ninguna parte, es una señal: o
estás inventando lenguaje que el proyecto no usa —reconsidéralo— o hay un hueco
de verdad, y entonces anótalo para `/domain-modeling`.

## Señala los conflictos con un ADR

Si tu salida contradice un ADR existente, dilo de forma explícita en vez de
pasarle por encima en silencio:

> _Contradice el ADR-0002 (la puerta estática sobre oxc), pero merece la pena
> reabrirlo porque…_ — citando el ADR por su número y su título, enlazado.

Un ADR posterior **revisa** a otro, no lo borra.

## Dónde escribir un hallazgo nuevo

Lo averiguado trabajando va al fichero de su tema en `docs/contexto/`; una
decisión estructural, a un ADR. Las dos reglas, con su porqué, están en
[`CONTEXT.md`](../../CONTEXT.md#dónde-escribir-un-hallazgo-nuevo) — que es donde
se mantienen, no aquí.

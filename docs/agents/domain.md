# Domain documentation

How the engineering skills should consume this repo's domain documentation when
exploring the code.

## Before exploring, read this

- **[`CONTEXT.md`](../../CONTEXT.md)** at the root. Here it is **not** the
  memory: it is an **index** pointing to one file per topic under
  [`docs/context/`](../context/). Open the index and from there **only the
  topic you need**; the why of reading it piecemeal and the count of what it
  costs in full are in the index itself.
- **[`docs/adr/`](../adr/)**: the ADRs that touch the area you're going to work
  in. `CONTEXT.md` links the existing ones at the end.

If any of these files doesn't exist, **proceed silently**. Don't flag its
absence and don't offer to create them up front. It matters here: this is a
template, and a site freshly started from it begins with no technical memory
and no decisions. An agent that opens the session asking for documentation of a
project that doesn't exist yet isn't helping. The `/domain-modeling` skill
creates them **lazily**, when a term actually gets resolved or a decision gets
made.

## The file structure

A single context (this repo):

```
/
├── CONTEXT.md            ← index: topic → file
├── docs/
│   ├── context/          ← the technical memory, one file per topic
│   │   └── <topic>.md
│   └── adr/              ← the structural decisions
│       └── NNNN-<decision>.md
└── src/
```

If the repo ever grew into several contexts, what would appear is a
`CONTEXT-MAP.md` at the root pointing to one `CONTEXT.md` per context, and
context-scoped ADRs under `src/<context>/docs/adr/`. **That is not the case
today**: don't look for either.

## Use the repo's vocabulary

When your output names a domain concept —an issue title, a refactor proposal, a
hypothesis, a test name—, use the term as `CONTEXT.md` or its topic file
defines it. Don't drift to synonyms: this repo has terms with a narrow,
deliberate meaning —the *quality gate*, the *dist check*, the *single source of
truth*, the gate's *seam*— and swapping them for something similar loses
exactly the distinction that led to naming them.

If the concept you need isn't written down anywhere, that's a signal: either
you're inventing language the project doesn't use —reconsider— or there's a
real gap, and then note it for `/domain-modeling`.

## Flag conflicts with an ADR

If your output contradicts an existing ADR, say so explicitly instead of
silently overriding it:

> _Contradicts ADR-0002 (the static gate on oxc), but it's worth reopening
> because…_ — citing the ADR by its number and title, linked.

A later ADR **revises** another one; it doesn't delete it.

## Where to write a new finding

What was found out while working goes to its topic file in `docs/context/`; a
structural decision, to an ADR. Both rules, with their why, are in
[`CONTEXT.md`](../../CONTEXT.md#where-to-write-a-new-finding) — which is where
they are maintained, not here.

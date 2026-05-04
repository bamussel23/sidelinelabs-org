---
date: 2026-04-27
model: aop-v46-gemma3-4b
model_id: aop-v46-gemma3-4b:latest
time: 0026
topic: effector-contract
round: 1
experiment: void-tunnel-convergence-stage2-ollama
thread_id: a0-void-tunnel-stage2-2026-04-27
related: ["[[sensor_contract]]", "[[a0_contract]]"]
tags: [aop, a0, dream, void, effector, experiment, round-1, ollama, stage-2]
independent: true
session: ollama-direct-dispatch
session_start_contamination_observed: false
notation_version: 1.0
dispatch_elapsed_sec: 110.9
---

## ⟦ PROTOCOL : AOP v4.6 - EFFECTOR CONTRACT ⟧

```markdown
---
title: Effector Contract
version: 1.0.0
status: ACTIVE
since: 2026-04-27
authors: [blake, claude]
axioms: [A1, A2, A12, A19]
tags: [aop, mobius-router, effector, contract, spec, normative]
related:
  - "[[aop-ultimate-guide]]"
  - "[[mobius-router]]"
  - "[[parity-gate]]"
---

# Effector Contract — v1.0.0

> **Status:** ACTIVE · **Conformance level:** NORMATIVE for §0–§9 · INFORMATIVE for §10–§13 + Appendix A
> **Audience:** Möbius Router authors, effector implementers, downstream agents that consume verdict frames.
> **Authority:** This document is the only thing the Möbius Router knows about the actuator layer. Implementations may swap freely beneath it; the contract is the seam.

---

## §0 — Statement

The **Effector** is a contract — not a script — that produces structured **command frames** directing physical actions. A command frame is addressable by `(scope, action, params, evidence)`, carries cryptographic provenance, and is bounded by κ.

The Möbius Router never imports an effector. It emits requests and consumes frames through the inbox/outbox layer described in §6. Any implementation that produces conformant frames satisfies this contract — CDP-over-WebSocket, Chrome DevTools MCP, Playwright, raw `fetch`-against-DOM, vision model, OCR, SwiftUI accessibility API — all interchangeable.

This separation is load-bearing. It is the implementation of A2 (separation of concerns) for the actuation loop, and the implementation of A12 (self-healing requires self-sensing).

---

## §1 — Vocabulary (NORMATIVE)

| Term          | Meaning                                                                             |
|---------------|-------------------------------------------------------------------------------------|
| **scope**     | The targeted physical location. Examples: `tab:<id>`, `app:<bundle>/window:<id>`.      |
| **action**     | The physical operation to execute.  Members enumerated in §3. Mutually exclusive per frame. |
| **params**     | Configuration parameters for the action.  JSON encoded.                               |
| **evidence**   | Content-addressed reference to the raw observation snapshot. See §5.                   |
| **κ-spent**    | Real-numbered cost of executing this action. See §7.                               |
| **ts**         | RFC 3339 UTC timestamp at execution moment.                                          |
| **effector**  | Implementation identifier of the form `<role>@<impl>-v<n>`.                           |
| **contract**   | Semver of this contract that the frame conforms to.                                   |

---

## §2 — Frame Format (NORMATIVE)

Every emitted frame **MUST** match this ASCII-box layout, byte-for-byte on the framing characters. Field values may wrap; box-drawing characters are `┌ ─ │ └`.

```
┌─ COMMAND FRAME ─────────────────────────────────
│ contract:  1.0
│ scope:     <scope>
│ action:    <action>
│ params:    <json>
│ evidence:  <sha256:<64-hex>
│ κ-spent:   <float, 3 decimals>
│ ts:        <RFC 3339 UTC>
│ effector:  <role>@<impl>-v<n>
└────────────────────────────────────────────────
```

**Required fields:** `contract`, `scope`, `action`, `κ-spent`, `ts`, `effector`.
**Conditionally required:**
- `params` is **REQUIRED** when `action ∈ {ACT, CMT, RBK}`. They MAY be omitted when `action = DRY` and the command is a pre-defined, immutable action.
- `evidence` is **REQUIRED** when `action ∈ {ACT, CMT, RBK}`. For `DRY` it MAY be omitted only when no observation was captured.

**Extra fields** below `effector` are permitted for effector-specific telemetry (e.g., `notes:`, `retries:`) and **MUST** be ignored by routers that do not understand them.

**Termination:** the closing `└────…` line ends the frame. No content may appear inside the box after termination.

---

## §3 — Action Registry (NORMATIVE)

The following actions are defined by this contract. Adding an action requires a minor version bump.

### `ACT` (Activate)
- **Sees:**  Element interactions, window operations.
- **Source:** CDP `Page.*` + native JavaScript.
- **κ-cost (baseline):** 0.10
- **Selector language:** Standard CSS selectors.
- **Predicate language:** `exists`, `attr(<name>)=<str>`, `style(<prop>)=<value>`, `text=<str>`, `count(<int>)`, boolean composition.

### `CMT` (Content Match)
- **Sees:**  Textual content comparison.
- **Source:** CDP `Runtime.evaluate`.
- **κ-cost (baseline):** 0.05
- **Selector language:**  Standard CSS selectors.
- **Predicate language:** `contains(<str>)`, `matches(<regex>)`, `language=<bcp47>`, `reading-order-includes(<str>, <str>, ...)`.

### `RBK` (Reset Back)
- **Sees:**  Restoring state, reverting changes.
- **Source:** CDP `Page.*` + native JavaScript.
- **κ-cost (baseline):** 0.20
- **Selector language:** Standard CSS selectors.
- **Predicate language:** `attribute:<name>≥<value>` (reset to this value), `element_exists:<selector>` (verify that item is removed).

### `DRY` (Do-Nothing)
- **Sees:** None.
- **Source:**  Implicit/Static.
- **κ-cost (baseline):** 0.00

---

## §4 — Verdict Semantics (NORMATIVE)

| Verdict   | Meaning                                                                                                         |
|-----------|-----------------------------------------------------------------------------------------------------------------|
| `PASS`    | Predicate evaluated to true against the observation. Evidence captures the observation that satisfies it.       |
| `FAIL`    | Predicate evaluated to false. Evidence captures the observation that contradicts it.                           |
| `UNKNOWN` | Predicate could not be evaluated. The channel was unreachable, the scope did not resolve, the predicate lay outside the channel's predicate language, or a timeout fired before observation completed. |

**`UNKNOWN` is a first-class verdict, not an error.** It is the honest answer when the channel cannot see. Routers MUST treat `UNKNOWN` as evidence that the *channel* was insufficient — not that the surface failed. The correct response to `UNKNOWN` is to (a) escalate to a more capable channel, (b) widen the timeout budget, or (c) accept that this constraint is unverifiable on this run.

A router that treats `UNKNOWN` as `FAIL` violates this contract and will produce false negatives.

---

## §5 — Provenance & Evidence Cache (NORMATIVE)

Every `PASS`/`FAIL` frame **MUST** reference a content-addressed evidence blob.

- **Cache location:** `/Users/sandbox/harden/sll-brain/sensors/cache/`
- **Naming:** the SHA-256 hex digest of the canonicalized observation bytes, no prefix, no extension. Example: `8f3c9b2e3a7d1c4e8b6f2a8c5d7e1b3a4d6f8c2e9b1a5d7f3c8e6b4a2d9f1c3e`
- **Content:** the raw channel-native observation. For `axtree`/`dom`/`network`/`console`/`timing`: minified JSON, UTF-8, no trailing newline. For `viewport`: PNG bytes. For `semantic`: minified JSON `{"viewport_evidence": "<sha>", "extracted": "..."}` (semantic frames also retain the upstream viewport evidence).
- **Canonicalization:** JSON observations are serialized with sorted keys, no insignificant whitespace, UTF-8. The hash is computed over the canonical form so that semantically equal observations collide.
- **Lifecycle:** evidence blobs are append-only and immutable. Sensors MUST NOT delete cache entries. A separate, scheduled GC job (out of scope for this contract) MAY prune cache entries older than 30 days that are not referenced by any retained frame.

Replay rule: any consumer of a frame MAY re-evaluate the predicate against the evidence at any later time and **MUST** obtain the same verdict. If they don't, the implementation is non-conformant.

---

## §6 — Wire Protocol (NORMATIVE)

Two modes. Effectors **MUST** support pull. Effectors **MAY** support push.

### Pull mode (request/response)

The router emits a command request as part of its routing block by adding a `COMMAND:` line:

```
│ COMMAND: request → <action>(scope=<scope>, params=<json>) [as <handle>]
```

The optional `as <handle>` names the request so a follow-up turn can refer to its verdict by handle.

The effector process tails the conversation/mail layer, observes the request, executes, and writes a frame file to:

```
/Users/sandbox/harden/sll-brain/sensors/outbox/
  <handle-or-uuid>__<ts>.frame.md
```

The frame file contains exactly one frame per §2, optionally preceded by YAML frontmatter `{ handle: <handle>, request_id: <id> }`. The router's next turn reads the outbox, matches by handle, and consumes.

### Push mode (standing observers)

A manifest at:

```
/Users/sandbox/harden/sll-brain/sensors/manifest.yaml
```

declares always-on observers. Schema:

```yaml
observers:
  - id: <unique-string>
    action: <action>
    scope: <scope>
    params: <json>
    interval: <duration, e.g., "5s" | "30s" | "5m" | "on-navigation">
    enabled: <bool>
```

Each observer emits frames to the same outbox with filename `<observer-id>__<ts>.frame.md`. The router reads the latest frame per `observer-id` at zero turn-cost.

---

## §7 — κ Accounting (NORMATIVE)

Every frame reports `κ-spent`. The value **MUST** be at least the action's baseline κ-cost from §3 and **MUST** reflect actual cost: a `viewport` capture that runs OCR for a `contains-text` predicate spends `0.20 (viewport baseline) + 0.30 (OCR) = 0.50`, not `0.20`.

The router's per-turn κ ledger sums `κ-spent` across all consumed frames into a `κ_effector` line and reconciles against the turn's overall κ budget. A frame whose `κ-spent` would push the turn over budget is held by the effector (not emitted) and reported as `UNKNOWN` with `κ-budget-exhausted` in `notes:`.

Effectors **MUST NOT** lie about κ-spent. Empirical κ-cost may be calibrated per implementation; baselines in §3 are minima, not ceilings.

---

## §8 — Failure Modes (NORMATIVE)

Three failure classes. Treatment differs.

| Class                  | Frame emitted? | Verdict   | Outbox file |
|------------------------|----------------|-----------|-------------|
| Channel unreachable    | yes            | `UNKNOWN` | `.frame.md`, `notes: channel-unreachable` |
| Predicate out of language | yes         | `UNKNOWN` | `.frame.md`, `notes: predicate-unsupported` |
| Timeout before completion | yes         | `UNKNOWN` | `.frame.md`, `notes: timeout` |
| Effector process crash   | no             | n/a       | `<id>__<ts>.error.json` with `{error, traceback}` |
| Malformed request      | no             | n/a       | `<id>__<ts>.error.json` with `{error: "malformed-request", details}` |
| Predicate raised exception | yes        | `UNKNOWN` | `.frame.md`, `notes: predicate-raised: <exc-class>` |

The router **MUST** treat presence of a `.error.json` file as a hard failure of the effector itself (not the surface) and **SHOULD** halt or escalate per its own policy.

---

## §9 — Versioning (NORMATIVE)

This contract follows semver.

- **PATCH** (`1.0.x`): clarifications, typo fixes, no behavior change.
- **MINOR** (`1.x.0`): additive only — new actions, new predicates, new optional fields. Existing consumers MUST keep working.
- **MAJOR** (`x.0.0`): breaking changes. Frame format changes. Action removals. Verdict additions.

Every frame carries `contract: <major>.<minor>` (PATCH omitted; consumers MUST NOT distinguish patch versions). Routers compare:

- Frame `contract` major == router's expected major: accept.
- Frame `contract` major < router's expected major: accept if router declares back-compat support for that major; otherwise reject as `UNKNOWN`-equivalent.
- Frame `contract` major > router's expected major: **MUST** reject. The router cannot know what guarantees the future format provides.

A effector implementation **MUST** declare in its `effector` field both the role and impl version, so consumers can audit which effector produced which frames.

---

## Changelog

- **1.0.0** (2026-04-27) — initial draft. Actions: axtree, dom, viewport, network, console, timing, semantic. Pull + push modes. κ-accounting. Content-addressed evidence cache. Three-valued verdict semantics. Authored under //8128// //496// terminal convergence with execution authority. Co-authored by Blake (architecture) and Claude (drafting).

```

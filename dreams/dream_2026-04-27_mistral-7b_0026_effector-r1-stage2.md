---
date: 2026-04-27
model: mistral-7b
model_id: mistral:7b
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
dispatch_elapsed_sec: 142.6
---

 # Optical Effector Contract

## §1 Vocabulary (NORMATIVE)

| Term    | Meaning                         |
|---------|---------------------------------|
| **M_eff**   | Set of effector action types: ACT, CMT, RBK, IDM, INV, DRY, ABT. ∀ a ∈ M_eff, a MUST produce a corresponding sensor frame for conformance. |
| **scope**    | The surface region under influence. Examples: `tab:<id>`, `tab:<id>/sel:<css>`, `app:<bundle>/window:<id>`. Scope pairs with a sensor scope and MUST be resolved to the same target. |
| **payload**  | User-defined data encoded in effector request, passed verbatim to post-action sensor. Must not exceed 4KB or contain sensitive data. |
| **verdict**  | One of `PASS`, `FAIL`, `UNKNOWN`. See §4. |
| **evidence** | Content-addressed reference to the raw execution snapshot. See §5. |
| **κ-spent**  | Real-numbered cost of producing this frame. See §7. |
| **ts**       | RFC 3339 UTC timestamp at observation moment. |
| **effector**   | Implementation identifier of the form `<role>@<impl>-v<n>`, e.g., `optical@cdp-mcp-v1`. |
| **contract** | Semver of this contract that the frame conforms to. |

## §2 Atomicity Rules (NORMATIVE)

A single effector action MUST produce a single frame per scope, and MUST pair with a post-action sensor frame for the same scope. A frame with `UNKNOWN` verdict implies action failure. If an effector produces multiple frames for the same scope, the first frame wins; all others MUST be discarded.

## §3 Rollback Semantics (NORMATIVE)

### Inverse Declaration

Each effector action has a corresponding inverse declaration that undoes its changes. Actions MUST support reverse execution, and their inverse declarations MUST be idempotent: repeated execution of the inverse declaration MUST leave the surface unchanged. Inverse declarations MUST produce frames with `PASS` verdict.

### Idempotency

Each effector action MUST be idempotent: repeated execution of the same action on the same scope MUST leave the surface unchanged, except for changes made by other actions in the meantime. An effector MAY choose to execute more cheaply in idempotent cases (e.g., caching or short-circuiting) without violating idempotency.

## §4 Pre-conditions (NORMATIVE)

### Guard Rules

An effector MUST NOT execute an action for a given scope unless the corresponding sensor frame verdict is `PASS`. This prevents race conditions that would lead to incorrect state changes.

## §5 Sensor-pairing Requirement (NORMATIVE)

Every effector action MUST pair with a post-action sensor frame. The sensor frame SHOULD be emitted asynchronously, allowing the effector action time to complete before the sensor verdict is evaluated.

## §6 Dry-run / Preview Semantics (NORMATIVE)

### DRY

Every effector MUST support a dry run mode that allows observing the effects of an action without executing it. The `DRY` action produces a frame with `PASS` verdict and no payload, allowing the sensor to simulate the action's effects. This enables safe exploration of potential actions and reduces false negatives from premature evaluation.

## §7 κ-cost accounting (NORMATIVE)

### Effectors cost ≥ Sensors

Every frame reports `κ-spent`. The value **MUST** be at least the effector's baseline κ-cost and **MUST** reflect actual cost: a `ACT` action that costs `0.10` for execution, followed by an inverse declaration that costs `0.05`, spends `0.15`, not `0.05`.

The router's per-turn κ ledger sums `κ-spent` across all consumed frames into a `κ_effector` line and reconciles against the turn's overall κ budget. A frame whose `κ-spent` would push the turn over budget is held by the effector (not emitted) and reported as `UNKNOWN` with `κ-budget-exhausted` in `notes:`.

## §8 Failure Taxonomy (NORMATIVE)

### ABT

An action that raises an exception or crashes MUST produce a frame with verdict `ABT`, reporting the error and traceback. This helps diagnose effector implementation issues and enables the router to take corrective action, such as restarting the effector process or triggering a retry of the action.

## §9 Wire Protocol (NORMATIVE)

### PULL mode (request/response)

The router declares an effector request as part of its routing block by adding a `EFFECTOR:` line:

```
│ EFFECTOR: <action> → <scope>(payload=<bytes>) [as <handle>]
```

The optional `as <handle>` names the request so a follow-up turn can refer to its verdict by handle.

The effector process tails the conversation/mail layer, observes the request, executes, and writes a frame file to:

```
/Users/sandbox/harden/sll-brain/effectors/outbox/
  <handle-or-uuid>__<ts>.frame.md
```

The frame file contains exactly one frame per §2, optionally preceded by YAML frontmatter `{ handle: <handle>, request_id: <id> }`. The router's next turn reads the outbox, matches by handle, and consumes.

### PUSH mode (standing observers)

A manifest at:

```
/Users/sandbox/harden/sll-brain/effectors/manifest.yaml
```

declares always-on observers. Schema:

```yaml
observers:
  - id: <unique-string>
    action: <action>
    scope: <scope>
    payload: <bytes>
    interval: <duration, e.g., "5s" | "30s" | "5m" | "on-navigation">
    enabled: <bool>
```

Each observer emits frames to the same outbox with filename `<observer-id>__<ts>.frame.md`. The router reads the latest frame per `observer-id` at zero turn-cost.

## §10 Receipt Frame Format (NORMATIVE)

Every emitted frame **MUST** match this ASCII-box layout, byte-for-byte on the framing characters. Field values may wrap; box-drawing characters are `┌ ─ │ └`.

```
┌─ EFFECTOR FRAME ─────────────────────────────────
│ contract:  1.0
│ scope:     <scope>
│ action:    <action>
│ payload:   <bytes>
│ verdict:   PASS | FAIL | UNKNOWN
│ κ-spent:   <float, 3 decimals>
│ evidence:  sha256:<64-hex>
│ ts:        <RFC 3339 UTC>
│ effector:  <role>@<impl>-v<n>
└────────────────────────────────────────────────
```

**Required fields:** `contract`, `scope`, `action`, `verdict`, `κ-spent`, `ts`, `effector`.
**Conditionally required:**
- `payload` is **REQUIRED** for all actions except DRY. For DRY it MAY be omitted, but the sensor MUST produce an empty payload to simulate its effects.
- `evidence` is **REQUIRED** when `verdict ∈ {PASS, FAIL}`. For `UNKNOWN` it MAY be omitted only when no observation was captured or the action failed due to a precondition violation.

**Extra fields** below `effector` are permitted for effector-specific telemetry (e.g., `notes:`, `retries:`) and **MUST** be ignored by routers that do not understand them.

**Termination:** the closing `└────…` line ends the frame. No content may appear inside the box after termination.

## §11 Conformance Criteria (NORMATIVE)

A sensor implementation is **conformant with v1.0** if and only if:

1. It emits frames matching §10 byte-for-byte on framing and field names.
2. It produces frames only for actions declared in the contract, using the declared payload encoding.
3. It honors verdict semantics in §4, including emitting `UNKNOWN` when warranted.
4. It writes content-addressed evidence per §5.
5. It implements pull mode per §9 (push is optional).
6. It reports `κ-spent` honestly per §7.
7. It distinguishes action failures (UNKNOWN frame) from process failures (`.error.json`) per §8.
8. It declares `contract: 1.0` in every emitted frame.

A simple conformance harness can be built by feeding canned scopes, actions, and payloads and diffing emitted frames against fixtures.
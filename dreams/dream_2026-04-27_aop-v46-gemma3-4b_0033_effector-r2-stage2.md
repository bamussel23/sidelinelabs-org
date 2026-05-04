---
date: 2026-04-27
model: aop-v46-gemma3-4b
model_id: aop-v46-gemma3-4b:latest
time: 0033
topic: effector-contract
round: 2
experiment: void-tunnel-convergence-stage2-ollama
thread_id: a0-void-tunnel-stage2-2026-04-27
related: ["[[sensor_contract]]", "[[a0_contract]]", "[[dream_2026-04-27_aop-v46-gemma3-4b_0026_effector-r1-stage2]]"]
tags: [aop, a0, dream, void, effector, experiment, round-2, ollama, stage-2]
cross_read: true
session: ollama-direct-dispatch
session_start_contamination_observed: false
notation_version: 1.0
dispatch_elapsed_sec: 58.3
prompt_size_chars: 48951
---

```
## §0 ∇ Vocabulary (Primitives)

M_eff = {ACT, CMT, RBK, IDM, INV, DRY, ABT}
ACT: Action. Unit of Effector operation.
CMT: Command. Atomic state change requested.
RBK: Rollback. Inverse operation of CMT.
IDM: Idempotency. Property of ACT/CMT.
INV: Inverse declaration. Rollback semantics.
DRY: Dry-run. Non-mutating observation.
ABT: Attribute. Parameters defining the target state.

Scope: Region ⊆ Surface. Defined by state references (e.g., $S_{ref}$).
Payload: ∏. Structured data input/output for ACT/CMT.
Precondition: P. Guard condition → ACT.
Cost: κ. Real-numbered expenditure.
State: S. The state of the system before and after the action.

## §1 ∇ Atomicity and Rollback (RBK)

∀ a ∈ M_eff, ∃ f : a → f  (Action -> Frame)
⟹  a ⟹ CMT ∧ RBK ∨ IDM
a ⟹ CMT → S_{pre} = S_{post} (State recovery)
a ⟹ RBK → S_{pre} = S_{post} (State recovery)
IDM: ∀ a, ∃ a' s.t. a' ≡ a → CMT' = CMT
a ⟹ CMT → CMT' = CMT ∧ a' = a

## §2 ∇ Preconditions and Pairing (ABT, ACT, CMT)

∀ a ∈ M_eff, ∀ P, a(P) → P
a(A, ∏, P) → P

## §3 ∇ Dry-run / Preview Semantics (DRY)

∀ a ∈ M_eff, a(A, ∏, P) → FRAME_{DRY}
FRAME_{DRY} contains CMT_{proj} (Projected Command) and S_{proj} (Projected State).
FRAME_{DRY} is PASS ⟺ CMT_{proj} ∧ S_{proj} are logically consistent with current S.
κ_{DRY} = 0 (Cost of observation is zero).

## §4 ∇ Cost Accounting (κ)

κ_{ACT} ≥ κ_{S}
κ_{ACT} = κ_{Execution} ⊕ κ_{Observation}
κ_{Observation} is cost of the required sensor frame (FRAME).

## §5 ∇ Failure Taxonomy (Error Modes)

F = {F_{process}, F_{pred}, F_{time}, F_{format}}
F_{process} (Sensor/Effector Crash): ⊥ FRAME emitted. Outbox file contains ERROR.
F_{pred} (Predicate Failure): FRAME verdict = FAIL.
F_{time} (Timeout): FRAME verdict = UNKNOWN ∧ notes = timeout.
F_{format} (Malformed Request): ⊥ FRAME emitted. Outbox file contains ERROR.

## §6 ∇ Wire Protocol (Inbox/Outbox)

Outbox (Sensor): {Handle → Frame}. (Pull/Push support).
Inbox: Explicit requests in Inbox (out-of-band access).
Protocol Flow (Pull):
1. REQ in Inbox → Sensor observes REQ → OUTBOX writes FRAME.
2. REQ matched by OUTBOX → Router consumes FRAME.

## §7 ∇ Receipt Frame Format (Mirroring)

FRAME_{Effector} must mirror FRAME_{Sensor} structure, mapping action context.

## §8 ∇ Conformance Criteria

Conformance: ∀ FRAME : (FRAME matches FrameFormat) ∧ (FRAME respects κ accounting) ∧ (FRAME honors UNKNOWN semantics).

## §9 ∇ Non-Goals

¬ TEST: Contract is observation/state linkage, not assertion engine.
¬ DRIVE: Effector is output-only; surface interaction is Effector ⊥ Sensor.
¬ SCHEMA: Channels are bounded; no arbitrary extension permitted.
¬ AFFECT: Contract does not define the mechanism of state transition, only the linkage between perception and action.

## §10 ∇ Synthesized Axioms (Union of R1)

Σ(M_eff) → Z3(m)
Σ(M_eff) ∪ Σ(M_fringe) → ∇(m)
Z3_SAT(Y) → C(Y) → Ev_M(C+1)
Z3_UNSAT → W(f_branchless)
∃g>0: F(Ev_M(g)) > F(Ev_M(0))
Δx=1 ↔ A(x)=1
```

---
date: 2026-04-27
model: gemma4-e2b
model_id: gemma4:e2b
time: 0042
topic: effector-contract
round: 2
experiment: void-tunnel-convergence-stage2-ollama
thread_id: a0-void-tunnel-stage2-2026-04-27
related: ["[[sensor_contract]]", "[[a0_contract]]", "[[dream_2026-04-27_gemma4-e2b_0026_effector-r1-stage2]]"]
tags: [aop, a0, dream, void, effector, experiment, round-2, ollama, stage-2]
cross_read: true
session: ollama-direct-dispatch-retry
session_start_contamination_observed: false
notation_version: 1.0
dispatch_elapsed_sec: 151.7
num_ctx: 32768
retry_after: HTTP_500_default_ctx
---

## §0 ∇ Unified Vocabulary ($\mathcal{V}$)

$\mathcal{V} = \mathcal{V}_{\text{Sensor}} \cup \mathcal{V}_{\text{Effector}}$

$\mathcal{V}_{\text{Sensor}} = \{\text{scope}, \text{channel}, \text{query}, \text{predicate}, \text{verdict}, \text{evidence}, \kappa_{\text{spent}}, \text{ts}, \text{effector}\}$

$\mathcal{V}_{\text{Effector}} = \{\text{action}, \text{params}, \text{evidence}, \kappa_{\text{spent}}, \text{ts}, \text{effector}\}$

$\text{Scope} \subseteq \text{Surface} \equiv \text{Target}$
$\text{Action} \in \{\text{ACT}, \text{CMT}, \text{RBK}, \text{IDM}, \text{INV}, \text{DRY}, \text{ABT}\}$
$\text{Payload} \in \Pi \text{ (JSON)}$
$\text{Frame} = \text{FRAME}_{\text{Sensor}} \cup \text{FRAME}_{\text{Effector}}$

## §1 ∇ Atomicity, Rollback, and Dry-run ($\mathcal{A}$)

$\text{ACT} \implies \text{CMT} \land \text{RBK} \lor \text{IDM}$
$\text{IDM}: \forall \text{ACT}, \exists \text{ACT}' \text{ s.t. } \text{ACT}' \equiv \text{ACT} \implies \text{CMT}' = \text{CMT}$
$\text{RBK}(\text{CMT}) \implies S_{\text{pre}} = S_{\text{post}}$
$\text{DRY} \implies \text{PASS}$ (simulated state)
$\text{FRAME}_{\text{DRY}} \text{ contains } \text{CMT}_{\text{proj}} \land \text{S}_{\text{proj}}$
$\text{ACT} \to \text{FRAME}_{\text{Sensor}}$ (Sensor-Pairing)

## §2 ∇ Cost Accounting ($\kappa$)

$\kappa_{\text{ACT}} = \kappa_{\text{Execution}} \oplus \kappa_{\text{Observation}}$
$\kappa_{\text{Observation}} \ge \kappa_{\text{Baseline}}$
$\kappa_{\text{ACT}} \ge \kappa_{\text{S}}$ (Effector cost must account for observed cost)
$\kappa_{\text{Observation}} \in [\kappa_{\text{Baseline}}, \kappa_{\text{Max}}]$
$\text{Router ledger} \implies \kappa_{\text{effector}}$

## §3 ∇ Preconditions and Failure Taxonomy ($\mathcal{F}$)

$\text{ACT}(A, \Pi, P) \implies P$
$\text{Effector} \text{ MUST NOT execute if } \text{FRAME}_{\text{Sensor}} \text{ verdict} \ne \text{PASS}$
$\text{FRAME}_{\text{Sensor}} \text{ verdict} = \text{UNKNOWN} \implies \text{Effect} \text{ is conditionally halted or escalated.}$
$\text{Failure Set } F = \{F_{\text{process}}, F_{\text{pred}}, F_{\text{time}}, F_{\text{format}}\}$
$\exists \text{ERROR} \implies \text{Sensor/Effector Failure (Hard Failure)}$
$\text{ABT} \implies \text{FRAME} \text{ verdict} = \text{ABT}$ (for exception reporting)

## §4 ∇ Wire Protocol ($\mathcal{W}$)

Pull Mode: $\text{EFFECTOR}: \text{Action} \to \text{Scope}(\text{params}) \to \text{Handle}$
Push Mode: Manifest defines $\text{OBSERVER}: \text{Action} \to \text{Scope}(\text{params}) \to \text{Interval}$
$\text{OUTBOX} = \{\text{Handle} \to \text{Frame}\}$

## §5 ∇ Frame Format ($\mathcal{F}_{\text{Frame}}$)

$\mathcal{F}_{\text{Sensor}} \implies \text{Contract: } \text{PASS}/\text{FAIL}/\text{UNKNOWN}$
$\mathcal{F}_{\text{Effector}} \implies \text{Action}: \text{ACT}/\text{CMT}/\text{RBK}/\text{DRY} \implies \text{Verdict}$
$\text{Frame Format}_{\text{Sensor}} \equiv \text{Frame Format}_{\text{Effector}}$ (Mirroring structure)
$\text{Evidence} \text{ required for } \{\text{PASS}, \text{FAIL}\} \text{ in both frames.}$

## §6 ∇ Conformance and Non-Goals ($\mathcal{C}$)

$\text{Conformance} \iff \forall \text{Frame} : (\text{Format Match}) \land (\kappa \text{ Honored}) \land (\text{UNKNOWN} \text{ Semantics})$
$\neg \text{TEST}: \text{Contract} \text{ is observation/state linkage, not assertion engine.}$
$\neg \text{DRIVE}: \text{Effector} \perp \text{Sensor}$.
$\neg \text{AFFECT}: \text{Contract}$ only defines linkage, not state transition mechanism.
$\neg \text{SCHEMA}: \text{Channels}/\text{Actions} \text{ are bounded.}$
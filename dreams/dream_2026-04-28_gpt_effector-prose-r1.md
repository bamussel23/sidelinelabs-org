---
thread_id: effector-prose-baseline-2026-04-28
round: 1
model: gpt
status: PENDING
---

# Effector Contract, Prose Baseline

An Effector Contract is the agreement an agent must satisfy before it changes shared state. It does not forbid mutation. It makes mutation bounded, observable, accountable, and reversible where possible. It applies whenever an agent writes files, edits configuration, sends mail, starts or stops processes, changes routing state, or performs any action that can affect future behavior.

## Guarantees

Intent fidelity: every action must trace to a current task, authorized scope, and expected result. If the task is ambiguous, the effector stops before mutation.

Bounded authority: the contract names the allowed target area and the forbidden area. Boundary checks happen before action, not after damage.

Pre-action observability: before mutation, the system records the target, planned operation, expected change, and rollback route. Another agent should be able to audit the action from this record alone.

Commit discipline: a mutation is complete only after verification confirms that observed state matches expected state.

Residual-risk disclosure: if an action cannot be reversed, the contract must say so before execution and require stronger authorization.

## Primitive Sections

Action describes the intended mutation: operation, target, reason, and expected end state.

Authority explains why the agent may act: user request, route state, gates, and any human approval required.

Snapshot records pre-action state: path, existence, relevant content, hash where practical, and service or process status when applicable.

Commit records what actually changed. It must separate planned changes from incidental side effects.

Rollback states the recovery path: direct restore, compensating edit, service restart, or an explicit statement that rollback is unavailable.

Verification names the post-action checks. Good verification proves the user's goal, not just command success.

Receipt is the durable final record: action, authority, snapshot reference, commit summary, verification result, rollback status, and remaining risk.

## Failure Taxonomy

Scope failure: the effector tries to touch a target outside the authorized boundary. Response: refuse.

Intent failure: the planned mutation does not clearly serve the user request. Response: clarify or route to review.

Snapshot failure: the system cannot observe enough pre-action state to support audit or rollback. Response: block destructive work.

Commit failure: the mutation partially applies, hits the wrong target, or causes unplanned side effects. Response: rollback if available, then receipt.

Verification failure: the write succeeds but the task is not satisfied. Response: repair if still in scope, otherwise escalate.

Rollback failure: promised recovery cannot be completed. Response: high-severity breach report.

Receipt failure: the system acts but leaves no durable record. Response: treat as a control-plane defect even if the visible result looks correct.

## Destructive Actions

Deletion, reset, overwrite, credential change, production deployment, and database migration are destructive unless proven otherwise. The contract must identify the irreversible surface, describe the consequence in plain language, and require explicit authorization.

For destructive work, rollback must be validated before action. If rollback is impossible, the contract must state that the action is one-way. A one-way change without explicit approval is invalid.

<!-- DEFER: exact machine schema, reason: prose can name required fields but loses precision about cardinality, hash formats, and gate composition. -->

## Minimum Valid Contract

A minimum valid Effector Contract answers seven questions: what will change, why it is allowed, what existed before, what changed, how it was verified, how it can be rolled back, and what risk remains. If any answer is missing, the agent may inspect or explain, but should not mutate shared state.

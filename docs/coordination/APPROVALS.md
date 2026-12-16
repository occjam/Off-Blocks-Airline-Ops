# Approval record

The project owner decides each action separately. A task assignment, a successful test, a GitHub permission or another assistant’s agreement does not grant approval.

## Current scope

| Item | Decision | Boundary |
|---|---|---|
| BASE-01 | Completed with approval | Snapshot preservation, branch creation and read-only coordination |
| DOC-01 | Publication approved | Seven documents in docs/coordination/ on development only |
| MODEL-01, PAINT-01, ART-01 | No integration approval recorded here | Keep existing work separate |
| FIN-01 | On hold | No further implementation, testing or integration |
| ENV-01, TEST-01 | Local scope approved | v432 isolated launcher and baseline tests only. See TESTING for coverage. |

## Decision process

Ask before each new action, including external coordination and access to additional resources. Present current behaviour, proposed change, calculations and worked examples where relevant, gameplay impact, affected systems, risks, rollback and planned checks.

Obtain separate decisions for implementation, testing, integration and deployment. Identify the exact revision, action and destination each time. Pause if the scope changes. A general agreement on the workflow cannot substitute for approval of a particular change.

## Decision entry

Record the task ID, date, requested action, revision, destination, decision, limits and any superseding decision. Keep private correspondence and credentials outside the public repository. If approval is missing or ambiguous, leave the action pending.

## 16 December 2026 · Synchronization

The owner authorized local launcher implementation, isolated testing and synchronization with GitHub and Claude. [Control Centre 0.5.0](https://github.com/occjam/Off-Blocks-Airline-Ops/tree/9157adc98bac955720f8f89955c3b85112b3269a/testbed) stays on a separate source branch. The coordination record belongs on development. No feature merge, main update, production deployment or personal save migration is included.

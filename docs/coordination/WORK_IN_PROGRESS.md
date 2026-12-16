# Integration handoffs

These are reported differences at Stage 3E-2. No merge comparison has established which lines conflict. Reconfirm each source revision before integration.

| ID | Last reported source | Risk to review |
|---|---|---|
| MODEL-01 | Local clone v426, 248f19a, plus separate panel work | Gulfstream and Caravan artwork may overlap newer changes. Distinguish Citation models from aircraft entries already in v432. |
| PAINT-01 | Local clone v430, 1682380, plus separate panel work | Compare index.html, studio/obpaint.js, sw.js and studio/m/<CODE>/ templates. Review obInit and S.obv for save compatibility. |
| ART-01 | Panel storage and v432 repository | Map panel assets to img/ and img/clean/ paths. Preserve repository-only airport files. Confirm which business jet artwork should remain. |
| FIN-01 | Separate local experiment | Exclude from baseline and integrations. Review structProfit, fcData and display changes individually. |

## Handoff form

- Task ID, owner and proposed outcome
- Source commit or panel revision and current development commit
- Changed files, functions and shared dependencies
- Asset table with panel identifier, repository path, format, size and SHA-256
- Save fields, migration behaviour and rollback limits
- Overlap with other work and proposed resolution
- Approval references, test evidence and remaining uncertainties

If direct branch access is unavailable, propose a text patch against a named commit plus a separate asset bundle. Obtain permission before transferring it. A missing panel file alone is insufficient evidence for deleting a repository file.

## 16 December 2026 · ENV-01

[Control Centre 0.5.0](https://github.com/occjam/Off-Blocks-Airline-Ops/tree/9157adc98bac955720f8f89955c3b85112b3269a/testbed) is available for v432. No model, paint kit, panel or finance changes were imported. Compare unpublished work separately, especially save initialization, cache versions and artwork mappings. Record the exact panel version alongside its Git base.

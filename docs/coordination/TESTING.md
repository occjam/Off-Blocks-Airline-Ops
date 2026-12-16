# Test plan and evidence

## Setup history

The v432 file inventory and branch commit checks passed. No gameplay tests were run on the complete Stage 3C copies during setup. Earlier isolated finance checks concerned a separate experiment and do not establish baseline behaviour.

## Test catalogue

Use an isolated test profile and disposable airline. Keep the main account signed out. Confirm cloud-save isolation before writing test data. Stop if a real airline, cloud restore prompt or unexpected build appears.

| ID | Check | Expected result |
|---|---|---|
| T01 | Identify the served build and cache state | The loaded game matches the approved revision |
| T02 | Open the dashboard and inspect network data | Airports and routes load without a network.json warning |
| T03 | Inspect agreed aircraft and airport examples | Images, maps and layouts match the expected assets |
| T04 | Create a disposable airline and reload | Only the test profile restores the airline |
| T05 | Compare a specified route under identical inputs | Explain every difference in passengers, revenue and costs |
| T06 | Review paint shop changes on disposable saves | Existing liveries survive reload and new templates load correctly |

T05 and T06 require their own feature-specific inputs and approval. For comparisons, record the game clock, starting state, weather, fares, billing period and any uncontrolled variation.

## Result form

Record task and test IDs, approved scope, build commit, environment, starting conditions, steps, expected and observed outcomes, evidence, and pass, fail or blocked status. Report failures before proposing repairs. Exclude account details and private save data from shared evidence.

## 16 December 2026 · ENV-01 and TEST-01

[Control Centre 0.5.0](https://github.com/occjam/Off-Blocks-Airline-Ops/tree/9157adc98bac955720f8f89955c3b85112b3269a/testbed) was tested on Windows with Edge, using only isolated local data. Both environments passed verification, concurrent startup, independent stop, emergency stop and restart checks. The packaged test recorded zero failures. The source build was repeated using the pinned GitHub ZIP.

- T01 passed for v432 identity and profile assignments. Cache contents were not audited individually.
- T02 passed for startup and network loading, including 4,007 airports. 67 blank names remain. No route economics comparison was run.
- T03 partial. Local HTTP checks matched 467 asset addresses and the PRN layout. Visual sign-off remains open.
- T04 passed. Both unique temporary saves survived an Edge restart. Earlier isolated tests also covered deletion, switching and stale tabs.
- T05 and T06 remain separate and pending. No changes to personal saves or production services.

The launcher blocks cloud and leaderboard access. Re-run Verify locally before launch. Historical results do not enable play.

# Test plan and evidence

## Current evidence

The v432 file inventory and branch commit checks passed. No gameplay tests were run on the complete Stage 3C copies during setup. Earlier isolated finance checks concerned a separate experiment and do not establish baseline behaviour.

## Proposed checks awaiting approval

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

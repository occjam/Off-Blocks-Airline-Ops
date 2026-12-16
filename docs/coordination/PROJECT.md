# Off Blocks | Development guide

Start with [VERSION](VERSION.md) to identify the reference build. Check [TASKS](TASKS.md) for ownership and [WORK_IN_PROGRESS](WORK_IN_PROGRESS.md) for overlapping changes. [APPROVALS](APPROVALS.md) records which actions may proceed. Use [TESTING](TESTING.md) for evidence and [CHANGELOG](CHANGELOG.md) for integrated changes.

## Where work belongs

- main holds the production source. Deployment is a separate decision.
- development is the shared integration reference. It does not automatically update local copies or Claude Artifacts.
- Keep each proposed change in a separate working copy or feature branch once approved. Never replace the whole game with an older panel export.

## Game files

| Location | Role |
|---|---|
| index.html | Interface, simulation, financial calculations and save handling |
| network.json and xp/ | Airport and route data, plus individual airport layouts |
| img/ and img/clean/ | Aircraft images and clean artwork |
| studio/ | Paint shop logic, fonts and templates |
| mapimg/ | Map resources |
| sw.js and manifest.webmanifest | Offline cache and installed app configuration |

## Before a handoff

With permission to inspect, read the current development commit. Compare it with the source revision and the last documented reference. If they differ, identify intervening changes and shared functions. Describe the proposed resolution before editing. Include asset paths, save compatibility, rollback and outstanding uncertainties.

After an approved integration, record the actual commit, update the affected entries together and identify any working copies still behind. Future chats must consult the register explicitly. These documents provide no automatic sync or access controls.

## Local testing

Use [Control Centre 0.5.0](https://github.com/occjam/Off-Blocks-Airline-Ops/tree/9157adc98bac955720f8f89955c3b85112b3269a/testbed) for the Windows test bed. The launcher builds both local game copies from the frozen v432 archive. Changing development does not change either local copy. Read [the test record](TESTING.md) before comparing an artifact.

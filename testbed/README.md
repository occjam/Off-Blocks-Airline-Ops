# Off Blocks • Local maintenance preview v432-dev1

Choose Verify under Development, then Launch Development. Original retains v432 for comparison. Close other copies of Control Centre first. This folder starts with new profiles. Keep your previous folder for existing airlines.

Development has a new hub selection action during search, exact airport code priority and country labels for blank cities, corrected cash display and a faster offline start. Its base commit still names v432. The Development HTML fingerprint intentionally differs. No GitHub release or integration has been made. Comparisons in Sync describe the base commit. Keep this preview separate when evaluating future changes.

Building this preview also requires Node.js (tested with Node 24). Build.ps1 validates the baseline archive, generates only the Development HTML and its separate inventory via Maintenance.cjs, checks both fingerprints and compiles the launcher.
# Off Blocks Windows test bed · Control Centre 0.8.0

Game baseline [v432](https://github.com/occjam/Off-Blocks-Airline-Ops/tree/2f04fbc6098087aba9e18d48f33598e9eb7060b9). The integration reference is development. This branch adds the Windows test bed separately. Development includes the four local maintenance changes. The Development button does not fetch a moving Git branch.

## Build locally

Use Windows x64 with .NET Framework 4.8, PowerShell and Edge. Download the [pinned game ZIP](https://github.com/occjam/Off-Blocks-Airline-Ops/archive/2f04fbc6098087aba9e18d48f33598e9eb7060b9.zip) and leave it zipped. Copy just the testbed directory from this branch into a short writable path. Windows reserves the game filename PRN.json, so avoid extracting the entire repository on Windows. The build reads the ZIP directly and maps that layout to a compatible filename.

Run `./Build.ps1 -Archive C:\path\to\game.zip` from the testbed directory. Build checks all 1,555 entries against the pinned manifest and compiles the launcher. The script stops if out already exists. Keep existing profiles outside version control. See [operating instructions](Start%20here.md).

## Release review

Use development as the shared reference. Check [coordination](https://github.com/occjam/Off-Blocks-Airline-Ops/tree/development/docs/coordination) and compare each contribution with its declared base. Record owner, changed paths, save compatibility and verification evidence. Conflict detection only flags potential overlaps. Check the full comparison before approval.

Independently review the commit and its pinned GitHub ZIP, including scripts, network behavior, asset mappings and save changes. Run Review.ps1 -Archive <zip> -Commit <full SHA> -Version <game version> to calculate fingerprints. This calculation does not establish trust. Only after owner approval save the four output lines as UTF-8 in Approvals/<full SHA>.txt beside the Control Centre folder. Keep approvals private. The existing game structure and isolation checks must still pass. No automatic merge, publishing or production changes.


See Start here.md for automatic companion CSV checks, asset review and the manifest format.


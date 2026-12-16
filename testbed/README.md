# Off Blocks Windows test bed · Control Centre 0.8.1

Development matches 8357f6f. See [regression results](Regression.md) or open Sync. Use a fresh folder and keep earlier profiles in place. Building requires Node.js (tested with 24).

Game baseline [v432](https://github.com/occjam/Off-Blocks-Airline-Ops/tree/2f04fbc6098087aba9e18d48f33598e9eb7060b9). The integration reference is development. This branch adds the Windows test bed separately. Development includes the three integrated fixes. The Development button does not fetch a moving Git branch.

## Build locally

Use Windows x64 with .NET Framework 4.8, PowerShell and Edge. Download the [pinned game ZIP](https://github.com/occjam/Off-Blocks-Airline-Ops/archive/2f04fbc6098087aba9e18d48f33598e9eb7060b9.zip) and leave it zipped. Copy just the testbed directory from this branch into a short writable path. Windows reserves the game filename PRN.json, so avoid extracting the entire repository on Windows. The build reads the ZIP directly and maps that layout to a compatible filename.

Run `./Build.ps1 -Archive C:\path\to\game.zip` from the testbed directory. Build checks all 1,555 entries against the pinned manifest and compiles the launcher. The script stops if out already exists. Keep existing profiles outside version control. See [operating instructions](Start%20here.md).

## Release review

Use development as the shared reference. Check [coordination](https://github.com/occjam/Off-Blocks-Airline-Ops/tree/development/docs/coordination) and compare each contribution with its declared base. Record owner, changed paths, save compatibility and verification evidence. Conflict detection only flags potential overlaps. Check the full comparison before approval.

Independently review the commit and its pinned GitHub ZIP, including scripts, network behavior, asset mappings and save changes. Run Review.ps1 -Archive <zip> -Commit <full SHA> -Version <game version> to calculate fingerprints. This calculation does not establish trust. Only after owner approval save the four output lines as UTF-8 in Approvals/<full SHA>.txt beside the Control Centre folder. Keep approvals private. The existing game structure and isolation checks must still pass. No automatic merge, publishing or production changes.


See Start here.md for automatic companion CSV checks, asset review and the manifest format.


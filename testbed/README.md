# Off Blocks Windows test bed · Control Centre 0.5.0

Game baseline [v432](https://github.com/occjam/Off-Blocks-Airline-Ops/tree/2f04fbc6098087aba9e18d48f33598e9eb7060b9). The integration reference is development. This branch adds the Windows test bed separately. Both launch targets start with identical v432 game content. The Development button does not fetch a moving Git branch.

## Build locally

Use Windows x64 with .NET Framework 4.8, PowerShell and Edge. Download the [pinned game ZIP](https://github.com/occjam/Off-Blocks-Airline-Ops/archive/2f04fbc6098087aba9e18d48f33598e9eb7060b9.zip) and leave it zipped. Copy just the testbed directory from this branch into a short writable path. Windows reserves the game filename PRN.json, so avoid extracting the entire repository on Windows. The build reads the ZIP directly and maps that layout to a compatible filename.

Run `./Build.ps1 -Archive C:\path\to\game.zip` from the testbed directory. Build checks all 1,555 entries against the pinned manifest and compiles the launcher. The script stops if out already exists. Keep existing profiles outside version control. See [operating instructions](Start%20here.md).

## Evidence and handoff · December 16, 2026

The packaged Windows build verified both columns, launched both Edge games, stopped them independently, reopened Original and cancelled a live verification. Both disposable airlines survived a full Edge restart. Earlier isolated runs also checked profile switching, independent deletion and stale-tab protection. Network data loaded with 4,007 airport records. 67 blank names remain a data issue. These checks do not cover all gameplay or future artifacts.

Reference executable SHA-256 `BCB9CB6B09AF112A4960E85C361F29150EFDC6F7A76BDF1C1A50D70686EF4730`. Rebuilding generates a new module ID. The release executable, private profiles and saves are excluded from source control.

Check [coordination](https://github.com/occjam/Off-Blocks-Airline-Ops/tree/development/docs/coordination) before making changes. Share base and target revisions, changed paths, asset mappings, save compatibility and verification evidence. Never replace v432 with an entire panel export. The game digest is pinned. A future changed build needs its own reviewed inventory and protection checks. No automatic Claude artifact updates, merges or production deployment.

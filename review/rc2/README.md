# v434 RC2 independent review

Review only. Production remains v433 at 22b6b1666fb0bb576febd7bb9dcc56d29c82cff2.
RC1 is 95b5e03a07209b5921e80eae4ae97a842bdcf0b1. The branch retains previous compatibility files.
Only Files.sha256 lists the 1772 packaged paths. Archive.sha256 covers the separately stored ZIP.

For a clean reproduction use Node 24 and an empty temporary OB directory. Export v433 and RC1 with git archive into $OB/v433/game and $OB/v434-RC1/game respectively. Use Linux for xp/PRN.json or rename that path to xp/PRN_layout.json when extracting for Windows.
Create $OB/v434-RC1/Files.sha256 from Files.sha256 by replacing 434-rc2. with 434-rc1. and recalculating SHA-256 for index.html and sw.js from RC1. The renamed files have identical bytes.
Run node review/rc2/RC434B/build.cjs with OB exported. Compare $OB/v434-RC2/game to Files.sha256 and the branch. Check the six embedded payloads against v433 independently. Check the service worker asset digests and the RC1 and deliberate mutation rejection tests.
The six earlier development scripts are for source inspection in their original directory structure. They require development inputs outside this repository. Do not run them against production.

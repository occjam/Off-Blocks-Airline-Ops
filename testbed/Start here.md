# Off Blocks Control Centre 0.7.0 | Windows local play

Use a short, writable folder and keep the full extracted Off Blocks directory together. Windows, .NET Framework 4.8 and Microsoft Edge are required. The application is unsigned. Respect Windows security warnings.

1. Open Control Centre/Release/OffBlocks.exe.
2. Select Verify under Baseline (Original), Development or both. Keep the Control Centre open while it checks the local files and restarts Edge with a disposable guest airline. This normally takes several seconds. Stop cancels a running check.
3. When the column shows five passes and Ready, choose Launch Original or Launch Development. Both games can run together. Use Play as guest for local play. Sign-in, cloud saves, leaderboard access and external services are disabled.
4. Use the square button on the game card to stop that environment. Emergency stop closes both managed games. Closing the Control Centre also ends the games. Let changes save before stopping.

Original uses 127.0.0.1:8080 and Development uses 127.0.0.1:8081. Do not open these addresses manually in a personal browser. Verification uses temporary data in Checks. Persistent progress belongs to Browser Profiles/Original and Browser Profiles/Development. Keep those directories private. Never replace a profile with a profile from the other environment. Extract updates separately and retain your previous folder and saves.

Select a status for details. A change to the configured game or profile can invalidate previous checks. Verify again after correcting the issue. For launch problems, close other instances using the same test profile, check the two ports and inspect Logs. Leave Edge policies intact. No administrator rights, personal accounts, Node or Playwright are needed.

Verification is local to this session. It checks the configured profile boundaries, blocks redirects, runs the protected game in a fresh profile, checks disabled cloud and ranking calls, loads the airport table, and confirms that a unique test save survives reload and browser restart. Prior side-by-side deletion and profile switching tests are historical evidence. No personal airline is read by Verify. Browser folder changes or a new Control Centre session may require fresh checks.

## Synchronization

Open Sync to see the GitHub development revision, shared tasks, possible file conflicts and recent notices. The launcher makes anonymous HTTPS requests to GitHub at startup and every 15 minutes while open. Sync now refreshes on demand. Offline play still works after local verification. The launcher sends no airline saves or browser data. Private Claude conversations and unpublished artifacts are outside this check.

Close both games before changing Development. Documentation alone does not trigger installation. A compatible game change needs an exact local approval and confirmation. The launcher downloads that revision, checks its files and runs live Edge checks before making the selection permanent. Keep the prior release and approval for rollback. Each release has separate saves. Restoring a build does not transfer saves. Keep the previous launcher folder too. Never copy unknown approval files into this folder.




## Comparing a Claude handoff

In Sync, enter the artifact version shown in Claude or a short label, then choose Compare HTML and select a standalone HTML export on a local drive (up to 16 MB). The preview compares the exact file with the reviewed local Development index and the GitHub development index. Confirm to replace the last record, or choose No to keep it. Only the label, UTC time and fingerprints are stored in Claude-handoff.txt. The export is never executed, uploaded or installed. The label can appear in local logs.

An exact match covers only that file. Separate images, datasets and saves require independent review. Formatting changes can produce a mismatch. GitHub checks refresh the comparison while the launcher is open. Reimport after each new export. Review warnings before updating. An artifact cannot grant release approval. Only reviewed GitHub revisions can be installed.

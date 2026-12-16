# Off Blocks • Local maintenance preview v432-dev1

Choose Verify under Development, then Launch Development. Original retains v432 for comparison. Close other copies of Control Centre first. This folder starts with new profiles. Keep your previous folder for existing airlines.

Development has a new hub selection action during search, exact airport code priority and country labels for blank cities, corrected cash display and a faster offline start. Its base commit still names v432. The Development HTML fingerprint intentionally differs. No GitHub release or integration has been made. Comparisons in Sync describe the base commit. Keep this preview separate when evaluating future changes.

# Off Blocks Control Centre 0.8.0 | Windows local play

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

In Sync, enter the artifact version shown in Claude or a short label, then choose Compare HTML and select a standalone HTML export on a local drive (up to 16 MB). The preview compares the exact file with the reviewed local Development index and the GitHub development index. Confirm to replace the last record, or choose No to keep it. The label, UTC time, fingerprints and normalized asset records are stored in Claude-handoff.txt. The export is never executed, uploaded or installed. The label can appear in local logs.

An exact match covers only that file. The asset check below covers images and datasets. Saves remain separate. Formatting changes can produce a mismatch. GitHub checks refresh the comparison while the launcher is open. Reimport after each new export. Review warnings before updating. An artifact cannot grant release approval. Only reviewed GitHub revisions can be installed.



## Checking images and datasets

For automatic checks place the CSV alongside the HTML, for example Panel.html and Panel-manifest.csv. In Sync select Compare HTML. Review the preview before saving. Alternatively use Attach CSV after recording the HTML. Importing new HTML without a matching report clears the previous asset results on confirmation.

Use the exact header below. The index.html row must include the SHA-256 of the selected export. A matching index binds the comparison to that HTML but does not authenticate the supplied asset hashes.

    relative_path,size_bytes,sha256,source,blob_id_or_url,notes

Use own panel file for direct files, IMGMAP mapped asset for references, and missing only for confirmed absences. Leave size and hash blank for missing files. External URL rows from Claude are ignored. Use relative game paths with forward slashes. Never include credentials or saves. The launcher stores only path, size, fingerprint and source. It does not retrieve external assets.

The check compares reported fingerprints with the selected Development release inventory. Use Verify for physical game files. A changed fingerprint or size, a confirmed absence, an extra path, an indirect reference without a hash or an unlisted asset all require review. Select Review files to search by path or status. Changing Development reruns the comparison. No comparison approves an install. Only an independently approved GitHub release can be activated.


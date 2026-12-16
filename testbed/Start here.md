# Off Blocks Control Centre 0.5.0 | Windows local play

Use a short, writable folder and keep the full extracted Off Blocks directory together. Windows, .NET Framework 4.8 and Microsoft Edge are required. The application is unsigned. Respect Windows security warnings.

1. Open Control Centre/Release/OffBlocks.exe.
2. Select Verify under Baseline (Original), Development or both. Keep the Control Centre open while it checks the local files and restarts Edge with a disposable guest airline. This normally takes several seconds. Stop cancels a running check.
3. When the column shows five passes and Ready, choose Launch Original or Launch Development. Both games can run together. Use Play as guest for local play. Sign-in, cloud saves, leaderboard access and external services are disabled.
4. Use the square button on the game card to stop that environment. Emergency stop closes both managed games. Closing the Control Centre also ends the games. Let changes save before stopping.

Original uses 127.0.0.1:8080 and Development uses 127.0.0.1:8081. Do not open these addresses manually in a personal browser. Verification uses temporary data in Checks. Persistent progress belongs to Browser Profiles/Original and Browser Profiles/Development. Keep those directories private. Never replace a profile with a profile from the other environment. Extract updates separately and retain your previous folder and saves.

Select a status for details. A change to the configured game or profile can invalidate previous checks. Verify again after correcting the issue. For launch problems, close other instances using the same test profile, check the two ports and inspect Logs. Leave Edge policies intact. No administrator rights, personal accounts, Node or Playwright are needed.

Verification is local to this session. It checks the configured profile boundaries, blocks redirects, runs the protected game in a fresh profile, checks disabled cloud and ranking calls, loads the airport table, and confirms that a unique test save survives reload and browser restart. Prior side-by-side deletion and profile switching tests are historical evidence. No personal airline is read by Verify. Browser folder changes or a new Control Centre session may require fresh checks.

# Off Blocks | Package 4 and 4A independent review

Development only. Fabian retains release approval. No deployment, merge, cloud sign-in or production saves. Base v434 at 070742d0288b8fd6af12d66d736496b662552d58. The first commit contains the original Option D build and failing backup evidence. Review the second commit for the fix.

From a clean checkout run `node review/package4/review.cjs` and visit http://127.0.0.1:43670/ in a disposable profile. Use guest mode. The launcher restricts connections and uses a separate local origin. On Windows use a filesystem supporting xp/PRN.json or extract that path as xp/PRN_layout.json. The launcher accepts both. The guest label still says Package 4D. Verify the final game files against 4A.sha256 from the repository root. The inherited README and legacy manifest are outside the game inventory.

## Review requests

- Check Overview, Rotations, Flight board, Briefing and Decisions on desktop and landscape. Inspect live flight times, map placement, base filters, maintenance forecasts, cancellations and restoration eligibility. Spare coverage is a forecast. No manual dispatch was added.
- Inspect bkImport and save in index.html. During the 400 ms reload window, try an immediate save, another import, and saves at 60 and 399 ms. Check the exact stored airline on restart. Confirm normal saving resumes, rejected imports and quota failures leave existing progress usable, and the revision marker protects other tabs. Assess any remaining race or storage risks.
- Repeat the original and alternate airline switch with distinct names and liveries. Investigate the intermittent painted Home image timeout. Test simultaneous tabs and physical phones if available. No live accounts.
- Report revision, environment, evidence, severity, reproduction steps, save compatibility and untested areas to Fabian. Review only. Keep changes out of this branch.

## Evidence

See baseline-tests.txt and results.txt. Browser scripts are test references injected by a local harness, not standalone pages. snap.js sets a simulated clock for fresh.js, test.js, large.js and restore4a.js. start.js supports qa.js for legacy migration. Cloud responses are simulated. Counts include repeated setup assertions. Development disables service worker registration and hides account controls. Do not release these files directly.

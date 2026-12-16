# Development regression passed · 16 December 2026

[Development 8357f6f](https://github.com/occjam/Off-Blocks-Airline-Ops/commit/8357f6f86f09214aeda1c2c2a358a48963158607) compared with local v432 (2f04fbc). Claude confirmed identical index.html in panel 1797445839-8a93 and its export. The file contains 4,097,820 bytes. SHA-256 is c6b9bf1f5874bdf76d1a98d804e8319b3fe97613afa2c2a4e40dc2e3a26414df.

| Area | Passed checks |
|---|---|
| Setup | MBJ via map and search, selection reset after changes and clearing, special characters |
| Search | 4,007 exact codes first and 67 country labels for missing cities |
| Finance | Negative, zero, fractional, regular and billion balances |
| Navigation | Six tabs before and after route setup on both versions |
| Operations | Purchase, accelerated delivery, MBJ to MIA route and forecasts in both directions, two simulated legs without duplicate payment |
| Saves | Exact stored data on Edge restart, v432 import, Development backup restore, invalid JSON and empty object rejection, isolation on the same browser profile |

Codex used disposable local Edge profiles, guest airlines and direct game functions. Final checks waited for map transitions and compared stored state before simulation resumed and applied rewards. The normal weather wait was active. Cloud saves, live weather responses, production gameplay and playing inside Claude were outside scope. HTML equality does not verify all external assets. No save migration or production release. These results apply to the named build and do not replace launcher verification.

## Control Centre 0.8.1 automatic GitHub checks passed · 16 December 2026

The earlier test environment could not resolve api.github.com. With network access enabled, the packaged launcher completed both read-only checks without a code change.

| Check | Time (UTC) | Result |
|---|---|---|
| Startup | 19:02:42 | Game content current |
| Automatic refresh | 19:02:50 | Fresh snapshot, game content current |

The timer was running at its default 15-minute interval. The test shortened it to eight seconds in memory for the second check. The packaged interval remains 15 minutes.

Both checks matched local Development to GitHub development at `8357f6f` and confirmed the index.html Git blob `f3a1a53424b36e5df5f801535895a4a022546368`. The test bed was at `e24653a` during verification. Production remained at v432 (`2f04fbc`). Neither check found incoming game changes or overlapping game paths. No update was installed.

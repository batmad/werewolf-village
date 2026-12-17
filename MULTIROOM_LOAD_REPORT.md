# RC45.70 Multi-Room Load and Soak Report

Runtime: Node.js v22.16.0. Active load windows are local diagnostics, not production capacity certification.

## Active multi-room load

| Backend | Rooms | Players | SSE | Movement requests | Coordinate changes | P95 |
|---|---:|---:|---:|---:|---:|---:|
| JSON | 3 | 30 | 30 | 840 | 840 | 20.19 ms |
| SQLite | 3 | 30 | 30 | 840 | 840 | 20.48 ms |
| JSON | 4 | 40 | 40 | 1,040 | 1,040 | 32.85 ms |
| SQLite | 4 | 40 | 40 | 1,040 | 1,040 | 27.46 ms |

All active load runs passed room isolation, role privacy, initial SSE delivery and movement-coordinate assertions.

## Soak and post-GC memory diagnostics

| Backend | Players | Active window | Movements | P95 | Post-GC heap drift |
|---|---:|---:|---:|---:|---:|
| JSON | 30 | 30.07 s | 5,220/5,220 | 17.45 ms | -0.33 MiB |
| SQLite | 30 | 5.18 s | 840/840 | 23.87 ms | +0.41 MiB |

- JSON used seven forced-GC heap samples; post-GC heap range 1.38 MiB.
- SQLite used three forced-GC heap samples; post-GC heap range 0.41 MiB.
- Every forced-GC sample confirmed GC execution.
- Both runs passed room isolation, role privacy and player snapshot delivery.

## Harness correction

The shared admission guard now counts actual room create/join attempts as `rooms × playersPerRoom`. The prior guard over-counted each room by one. Four unit tests cover exact-limit acceptance, over-limit rejection and invalid dimensions. The server's actual 40-attempt policy was not changed.

## Interpretation and limitations

- The SQLite 40-player active-load test is now complete.
- The JSON soak lasted only 30 seconds; SQLite soak lasted about five seconds. Neither certifies 60–120 minute stability or absence of memory leaks.
- RSS can remain elevated after garbage collection because V8/runtime allocators may retain pages; short-window RSS alone is not a leak diagnosis.
- CI Chromium browser acceptance, Docker build/runtime, long staging soak, sustained external load, physical mobile acceptance, HTTPS staging and independent security review remain open.

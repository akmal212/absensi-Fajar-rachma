# Graph Report - absensi Fajar-rachma  (2026-12-16)

## Corpus Check
- 145 files · ~53,066 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .example 1, .apk 1)

## Summary
- 908 nodes · 2854 edges · 38 communities (26 shown, 12 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 35 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `94ff2d82`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- sync.ts
- time.ts
- lucide-react
- archive.ts
- 3D CAD Viewer (Hardware)
- auth.ts
- TabName
- sinkron/actions.ts
- next
- buffer.ts
- TypeScript Config
- dependencies
- Google Token Script
- Device Simulator
- NPM Scripts
- School Brand Identity
- PDFKit Typings
- Casing Component Fit
- PostCSS Config
- Admin Loading
- Print Layout Mode
- Print layout mode (Susunan cetak) vs assembled, exploded slider, section cut
- { GET, POST }
- components.json
- setup-sheet.ts
- eslint.config.mjs
- LocalBackend
- session.ts
- pegawai.ts
- tailwind-merge
- db.ts
- ui.tsx

## God Nodes (most connected - your core abstractions)
1. `next` - 51 edges
2. `nowParts()` - 49 edges
3. `audit()` - 39 edges
4. `lucide-react` - 38 edges
5. `listPegawai()` - 33 edges
6. `getSettings()` - 33 edges
7. `react` - 28 edges
8. `formatTanggal()` - 27 edges
9. `db` - 26 edges
10. `FormMsg()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `ESP32 Device HTTPS JSON API (pair/start, pair/status, attendance, heartbeat)` --shares_data_with--> `TODO: Complete ESP32 firmware (keypad menu, LCD UI, RTC+NTP, LittleFS, HTTP POST sync)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `Device Pairing Flow (6-digit code on LCD, admin claim, one-time token)` --shares_data_with--> `LCD 16x2 + PCF8574 I2C Backpack (0x27, 5V)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `ESP32 Device HTTPS JSON API (pair/start, pair/status, attendance, heartbeat)` --shares_data_with--> `LittleFS Offline Attendance Log (/offline_log.csv, >50k rows)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `IzinForm()` --indirect_call--> `ajukanIzin()`  [INFERRED]
  web/src/app/(guru)/izin/ajukan/izin-form.tsx → web/src/app/(guru)/izin/actions.ts
- `RekeningForm()` --indirect_call--> `saveRekening()`  [INFERRED]
  web/src/app/(guru)/profil/forms.tsx → web/src/app/(guru)/profil/actions.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **ESP32 device API flow** — web_readme_device_pairing, web_readme_device_api, web_readme_idempotent_events, web_readme_simulate_device [EXTRACTED 1.00]
- **Fingerprint attendance device hardware stack** — project_recap_handover_sistem_absensi_sidik_jari_iot_esp32_wemos_d1_mini, project_recap_handover_sistem_absensi_sidik_jari_iot_as608_sensor, project_recap_handover_sistem_absensi_sidik_jari_iot_lcd_16x2_i2c, project_recap_handover_sistem_absensi_sidik_jari_iot_rtc_ds3231, project_recap_handover_sistem_absensi_sidik_jari_iot_keypad_4x4, project_recap_handover_sistem_absensi_sidik_jari_iot_buzzer [EXTRACTED 1.00]
- **Three-part 3D printed casing** — project_recap_handover_sistem_absensi_sidik_jari_iot_front_shell, project_recap_handover_sistem_absensi_sidik_jari_iot_back_cover, project_recap_handover_sistem_absensi_sidik_jari_iot_din_rail_clip [EXTRACTED 1.00]

## Communities (38 total, 12 thin omitted)

### Community 0 - "sync.ts"
Cohesion: 0.15
Nodes (17): dynamic, GET, handle(), maxDuration, POST, getMeta(), setMeta(), TAB_NAMES (+9 more)

### Community 1 - "time.ts"
Cohesion: 0.08
Nodes (54): @react-pdf/renderer, server-only, @react-pdf/renderer@^4.9.2, BuatDaftarBtn(), GajiRow, AdminGaji(), metadata, Rekap() (+46 more)

### Community 2 - "lucide-react"
Cohesion: 0.06
Nodes (68): @base-ui/react, lucide-react, react, @base-ui/react@^1.9.0, AbsensiEditor(), Rec, EditModal(), GajiTable() (+60 more)

### Community 3 - "archive.ts"
Cohesion: 0.09
Nodes (34): ArsipState, jalankanArsip(), previewArsip(), PreviewState, ArchiveResult, csvCell(), esc(), inRange() (+26 more)

### Community 4 - "3D CAD Viewer (Hardware)"
Cohesion: 0.05
Nodes (49): 3D CAD Viewer (Three.js r128, exploded view, inspector), addCadDimension() (3D dimension lines + HTML badges), buildBackCover() (standoffs, keyholes, USB cutout, corner screws), buildDinRailSystem() (clip profile + TS35 rail 35x7.5), buildElectronics() (LCD, keypad, AS608, PCB+Wemos, USB-C), buildFrontShell(), Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout, DIM constants (1 unit = 1 mm) for casing and components (+41 more)

### Community 5 - "auth.ts"
Cohesion: 0.17
Nodes (15): kunciGaji(), loginId(), LoginForm(), HeroOrnaments(), LoginPhoto(), PageBackdrop(), LoginPage(), metadata (+7 more)

### Community 6 - "TabName"
Cohesion: 0.28
Nodes (4): Backend, colLetter(), SheetsBackend, TabName

### Community 7 - "sinkron/actions.ts"
Cohesion: 0.26
Nodes (11): jalankan(), kosongkanBuffer(), ringkas(), sinkronSekarang(), SinkronState, dynamic, fmt(), metadata (+3 more)

### Community 8 - "next"
Cohesion: 0.06
Nodes (54): motion, next, next-themes, sonner, nextConfig, motion@^15.0.3, next-themes@^0.4.6, sonner@^2.0.8 (+46 more)

### Community 9 - "buffer.ts"
Cohesion: 0.14
Nodes (23): BufferedBackend, colsOf(), Data, g, isDown(), loadedKey(), Local, lockId() (+15 more)

### Community 10 - "TypeScript Config"
Cohesion: 0.11
Nodes (26): eslint, eslint-config-next, tailwindcss, @tailwindcss/postcss, tsx, @types/leaflet, @types/node, @types/pg (+18 more)

### Community 12 - "dependencies"
Cohesion: 0.06
Nodes (31): class-variance-authority, clsx, exceljs, @googleapis/drive, @googleapis/gmail, leaflet, next-auth, pg (+23 more)

### Community 13 - "Google Token Script"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 14 - "Device Simulator"
Cohesion: 0.22
Nodes (7): dotenv, google-auth-library, google-auth-library@^11.4.0, dotenv@^18.0.10, client, server, url

### Community 15 - "NPM Scripts"
Cohesion: 0.25
Nodes (3): [cmd, ...args], d, FILE

### Community 16 - "School Brand Identity"
Cohesion: 0.25
Nodes (8): scripts, build, dev, google:token, lint, setup:sheet, simulate:device, start

### Community 17 - "PDFKit Typings"
Cohesion: 0.33
Nodes (4): by, ms, n, t0

### Community 18 - "Casing Component Fit"
Cohesion: 0.67
Nodes (3): Fajar Rachma school brand identity, Green brand color, School logo: green serif letter R in rounded frame

### Community 29 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 30 - "setup-sheet.ts"
Cohesion: 0.22
Nodes (12): bcryptjs, @googleapis/sheets, @googleapis/sheets@^18.3.0, api, colLetter(), key, main(), DEFAULT_SETTINGS (+4 more)

### Community 31 - "eslint.config.mjs"
Cohesion: 0.25
Nodes (6): @eslint/eslintrc, compat, __dirname, eslintConfig, __filename, @eslint/eslintrc@^3

### Community 32 - "LocalBackend"
Cohesion: 0.42
Nodes (4): blocksDescending(), LocalBackend, toStr(), seedLocalDb()

### Community 33 - "session.ts"
Cohesion: 0.06
Nodes (66): zod, jam, Koreksi, sec(), simpanAbsensi(), antreEnroll(), batalkanPerintah(), cabutPerangkat() (+58 more)

### Community 34 - "pegawai.ts"
Cohesion: 0.06
Nodes (79): batalTransfer(), buatDaftarGaji(), bukaGaji(), Edit, gagal, simpanGaji(), tandaiTransfer(), prosesIzin() (+71 more)

### Community 36 - "db.ts"
Cohesion: 0.15
Nodes (16): dynamic, GET(), maxDuration, rangeBeforeToday(), bufferEnabled(), backend(), buffered(), CACHE_MS (+8 more)

### Community 37 - "ui.tsx"
Cohesion: 0.07
Nodes (60): AdminAbsensi(), isDate(), Loc(), metadata, ArsipPanel(), cek(), kirim(), AuditPage() (+52 more)

## Ambiguous Edges - Review These
- `Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout` → `Buzzer Aktif 3.3V (12mm) + resistor 100-220 ohm`  [AMBIGUOUS]
  3d_cad_viewer_sistem_absensi_sidik_jari_iot.html · relation: conceptually_related_to

## Knowledge Gaps
- **24 isolated node(s):** `{ GET, POST }`, `Fajar Rachma school brand identity`, `Green brand color`, `Component fit check panel (renderChecks, renderFit clearances)`, `Wemos D1 Mini, RTC DS3231 + CR2032 holder (14.7 mm), USB-C socket component dims` (+19 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 254 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `sync.ts`, `session.ts`, `pegawai.ts`, `archive.ts`, `time.ts`, `ui.tsx`, `lucide-react`, `sinkron/actions.ts`, `auth.ts`, `TypeScript Config`, `dependencies`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **What connects `{ GET, POST }`, `Fajar Rachma school brand identity`, `Green brand color` to the rest of the system?**
  _24 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `time.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07511737089201878 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `lucide-react` to `time.ts`, `pegawai.ts`, `ui.tsx`, `auth.ts`, `sinkron/actions.ts`, `next`, `TypeScript Config`, `dependencies`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `lucide-react` be split into smaller, more focused modules?**
  _Cohesion score 0.060352233676975946 - nodes in this community are weakly interconnected._
- **Why does `server-only` connect `time.ts` to `sync.ts`, `session.ts`, `pegawai.ts`, `archive.ts`, `db.ts`, `auth.ts`, `buffer.ts`, `TypeScript Config`, `dependencies`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout` and `Buzzer Aktif 3.3V (12mm) + resistor 100-220 ohm`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
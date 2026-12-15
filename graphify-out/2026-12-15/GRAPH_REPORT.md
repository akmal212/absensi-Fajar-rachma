# Graph Report - absensi Fajar-rachma  (2026-12-15)

## Corpus Check
- 134 files · ~51,494 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .example 1, .apk 1)

## Summary
- 837 nodes · 2664 edges · 35 communities (26 shown, 9 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 35 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `523974c5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- pegawai.ts
- time.ts
- gaji/actions.ts
- archive.ts
- 3D CAD Viewer (Hardware)
- sync.ts
- absen-flow.tsx
- settings.ts
- getBranding
- buffer.ts
- TypeScript Config
- TabName
- dependencies
- Google Token Script
- Device Simulator
- NPM Scripts
- School Brand Identity
- PDFKit Typings
- Casing Component Fit
- PostCSS Config
- Admin Loading
- session.ts
- Print Layout Mode
- Print layout mode (Susunan cetak) vs assembled, exploded slider, section cut
- { GET, POST }
- import-form.tsx
- setup-sheet.ts
- eslint.config.mjs
- db.ts
- LocalBackend
- pengaturan/actions.ts

## God Nodes (most connected - your core abstractions)
1. `next` - 51 edges
2. `nowParts()` - 39 edges
3. `lucide-react` - 37 edges
4. `listPegawai()` - 33 edges
5. `getSettings()` - 33 edges
6. `audit()` - 26 edges
7. `db` - 26 edges
8. `FormMsg()` - 25 edges
9. `TabName` - 24 edges
10. `requireUser()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `ESP32 Device HTTPS JSON API (pair/start, pair/status, attendance, heartbeat)` --shares_data_with--> `TODO: Complete ESP32 firmware (keypad menu, LCD UI, RTC+NTP, LittleFS, HTTP POST sync)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `Device Pairing Flow (6-digit code on LCD, admin claim, one-time token)` --shares_data_with--> `LCD 16x2 + PCF8574 I2C Backpack (0x27, 5V)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `ESP32 Device HTTPS JSON API (pair/start, pair/status, attendance, heartbeat)` --shares_data_with--> `LittleFS Offline Attendance Log (/offline_log.csv, >50k rows)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `set()` --calls--> `compressImage()`  [EXTRACTED]
  web/src/app/(guru)/absen/absen-flow.tsx → web/src/lib/image.ts
- `IzinForm()` --indirect_call--> `ajukanIzin()`  [INFERRED]
  web/src/app/(guru)/izin/ajukan/izin-form.tsx → web/src/app/(guru)/izin/actions.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **ESP32 device API flow** — web_readme_device_pairing, web_readme_device_api, web_readme_idempotent_events, web_readme_simulate_device [EXTRACTED 1.00]
- **Fingerprint attendance device hardware stack** — project_recap_handover_sistem_absensi_sidik_jari_iot_esp32_wemos_d1_mini, project_recap_handover_sistem_absensi_sidik_jari_iot_as608_sensor, project_recap_handover_sistem_absensi_sidik_jari_iot_lcd_16x2_i2c, project_recap_handover_sistem_absensi_sidik_jari_iot_rtc_ds3231, project_recap_handover_sistem_absensi_sidik_jari_iot_keypad_4x4, project_recap_handover_sistem_absensi_sidik_jari_iot_buzzer [EXTRACTED 1.00]
- **Three-part 3D printed casing** — project_recap_handover_sistem_absensi_sidik_jari_iot_front_shell, project_recap_handover_sistem_absensi_sidik_jari_iot_back_cover, project_recap_handover_sistem_absensi_sidik_jari_iot_din_rail_clip [EXTRACTED 1.00]

## Communities (35 total, 9 thin omitted)

### Community 0 - "pegawai.ts"
Cohesion: 0.07
Nodes (55): zod, tandaiTransfer(), optEmail, P, resetPassword(), safe(), simpanPegawai(), ImportState (+47 more)

### Community 1 - "time.ts"
Cohesion: 0.07
Nodes (71): next, nextConfig, AdminAbsensi(), isDate(), Loc(), metadata, dynamic, metadata (+63 more)

### Community 2 - "gaji/actions.ts"
Cohesion: 0.06
Nodes (68): lucide-react, next-auth, react, next-auth@^5.0.0-beta.32, AbsensiEditor(), Rec, batalTransfer(), buatDaftarGaji() (+60 more)

### Community 3 - "archive.ts"
Cohesion: 0.08
Nodes (32): ArsipState, jalankanArsip(), previewArsip(), PreviewState, ArsipPanel(), cek(), kirim(), AuditPage() (+24 more)

### Community 4 - "3D CAD Viewer (Hardware)"
Cohesion: 0.05
Nodes (49): 3D CAD Viewer (Three.js r128, exploded view, inspector), addCadDimension() (3D dimension lines + HTML badges), buildBackCover() (standoffs, keyholes, USB cutout, corner screws), buildDinRailSystem() (clip profile + TS35 rail 35x7.5), buildElectronics() (LCD, keypad, AS608, PCB+Wemos, USB-C), buildFrontShell(), Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout, DIM constants (1 unit = 1 mm) for casing and components (+41 more)

### Community 5 - "sync.ts"
Cohesion: 0.15
Nodes (22): dynamic, GET(), maxDuration, dynamic, GET, handle(), maxDuration, POST (+14 more)

### Community 6 - "absen-flow.tsx"
Cohesion: 0.12
Nodes (18): leaflet, leaflet@^1.9.4, AbsenFlow(), PhotoPicker(), capture(), set(), stop(), Pos (+10 more)

### Community 7 - "settings.ts"
Cohesion: 0.06
Nodes (60): server-only, jam, Koreksi, sec(), simpanAbsensi(), Body, POST, GET() (+52 more)

### Community 8 - "getBranding"
Cohesion: 0.12
Nodes (23): HeroOrnaments(), LoginPhoto(), PageBackdrop(), LoginPage(), metadata, generateMetadata(), generateViewport(), RootLayout() (+15 more)

### Community 9 - "buffer.ts"
Cohesion: 0.14
Nodes (24): BufferedBackend, colsOf(), Data, g, isDown(), loadedKey(), Local, lockId() (+16 more)

### Community 10 - "TypeScript Config"
Cohesion: 0.11
Nodes (26): eslint, eslint-config-next, tailwindcss, @tailwindcss/postcss, tsx, @types/leaflet, @types/node, @types/pg (+18 more)

### Community 11 - "TabName"
Cohesion: 0.28
Nodes (4): Backend, colLetter(), SheetsBackend, TabName

### Community 12 - "dependencies"
Cohesion: 0.11
Nodes (19): exceljs, @googleapis/drive, @googleapis/gmail, pg, react-dom, react-leaflet, dependencies, bcryptjs@^3.0.3 (+11 more)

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

### Community 21 - "session.ts"
Cohesion: 0.07
Nodes (47): @react-pdf/renderer, @react-pdf/renderer@^4.9.2, simpanGaji(), prosesIzin(), ProsesIzin(), go(), GET, GET (+39 more)

### Community 29 - "import-form.tsx"
Cohesion: 0.20
Nodes (13): importPegawai(), ImportForm(), TemplateLink(), TONE, ImportPage(), metadata, ALIAS, IMPORT_COLUMNS (+5 more)

### Community 30 - "setup-sheet.ts"
Cohesion: 0.20
Nodes (13): bcryptjs, @googleapis/sheets, @googleapis/sheets@^18.3.0, api, colLetter(), key, main(), DEFAULT_SETTINGS (+5 more)

### Community 31 - "eslint.config.mjs"
Cohesion: 0.22
Nodes (6): @eslint/eslintrc, compat, __dirname, eslintConfig, __filename, @eslint/eslintrc@^3

### Community 32 - "db.ts"
Cohesion: 0.21
Nodes (9): backend(), CACHE_MS, Cell, createBackend(), g, LOCAL_FILE, LocalData, sheetsBackend() (+1 more)

### Community 33 - "LocalBackend"
Cohesion: 0.49
Nodes (3): blocksDescending(), LocalBackend, toStr()

### Community 34 - "pengaturan/actions.ts"
Cohesion: 0.13
Nodes (32): gantiLatarLogin(), gantiLogo(), hapusLibur(), hhmm, resetLatarLogin(), resetLogo(), S, simpanPengaturan() (+24 more)

## Ambiguous Edges - Review These
- `Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout` → `Buzzer Aktif 3.3V (12mm) + resistor 100-220 ohm`  [AMBIGUOUS]
  3d_cad_viewer_sistem_absensi_sidik_jari_iot.html · relation: conceptually_related_to

## Knowledge Gaps
- **24 isolated node(s):** `{ GET, POST }`, `Fajar Rachma school brand identity`, `Green brand color`, `Component fit check panel (renderChecks, renderFit clearances)`, `Wemos D1 Mini, RTC DS3231 + CR2032 holder (14.7 mm), USB-C socket component dims` (+19 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 230 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `time.ts` to `pegawai.ts`, `gaji/actions.ts`, `archive.ts`, `pengaturan/actions.ts`, `sync.ts`, `absen-flow.tsx`, `settings.ts`, `getBranding`, `TypeScript Config`, `dependencies`, `session.ts`, `import-form.tsx`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **What connects `{ GET, POST }`, `Fajar Rachma school brand identity`, `Green brand color` to the rest of the system?**
  _24 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `pegawai.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07372229760289462 - nodes in this community are weakly interconnected._
- **Why does `server-only` connect `settings.ts` to `db.ts`, `time.ts`, `gaji/actions.ts`, `archive.ts`, `pengaturan/actions.ts`, `pegawai.ts`, `sync.ts`, `buffer.ts`, `TypeScript Config`, `dependencies`, `session.ts`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `time.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07130584192439862 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `gaji/actions.ts` to `pegawai.ts`, `time.ts`, `pengaturan/actions.ts`, `archive.ts`, `absen-flow.tsx`, `settings.ts`, `getBranding`, `TypeScript Config`, `dependencies`, `session.ts`, `import-form.tsx`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout` and `Buzzer Aktif 3.3V (12mm) + resistor 100-220 ohm`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
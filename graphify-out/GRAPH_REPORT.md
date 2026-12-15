# Graph Report - absensi Fajar-rachma  (2026-12-15)

## Corpus Check
- 137 files · ~52,008 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .example 1, .apk 1)

## Summary
- 843 nodes · 2671 edges · 32 communities (21 shown, 11 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 35 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5fefc536`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- pegawai.ts
- time.ts
- lucide-react
- archive.ts
- 3D CAD Viewer (Hardware)
- auth.ts
- absen-flow.tsx
- files.ts
- next
- db.ts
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
- setup-sheet.ts
- eslint.config.mjs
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
10. `formatTanggal()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `ESP32 Device HTTPS JSON API (pair/start, pair/status, attendance, heartbeat)` --shares_data_with--> `TODO: Complete ESP32 firmware (keypad menu, LCD UI, RTC+NTP, LittleFS, HTTP POST sync)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `Device Pairing Flow (6-digit code on LCD, admin claim, one-time token)` --shares_data_with--> `LCD 16x2 + PCF8574 I2C Backpack (0x27, 5V)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `ESP32 Device HTTPS JSON API (pair/start, pair/status, attendance, heartbeat)` --shares_data_with--> `LittleFS Offline Attendance Log (/offline_log.csv, >50k rows)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `PayModal()` --indirect_call--> `tandaiTransfer()`  [INFERRED]
  web/src/app/admin/gaji/gaji-table.tsx → web/src/app/admin/gaji/actions.ts
- `PegawaiEditor()` --indirect_call--> `simpanPegawai()`  [INFERRED]
  web/src/app/admin/pegawai/editor.tsx → web/src/app/admin/pegawai/actions.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **ESP32 device API flow** — web_readme_device_pairing, web_readme_device_api, web_readme_idempotent_events, web_readme_simulate_device [EXTRACTED 1.00]
- **Fingerprint attendance device hardware stack** — project_recap_handover_sistem_absensi_sidik_jari_iot_esp32_wemos_d1_mini, project_recap_handover_sistem_absensi_sidik_jari_iot_as608_sensor, project_recap_handover_sistem_absensi_sidik_jari_iot_lcd_16x2_i2c, project_recap_handover_sistem_absensi_sidik_jari_iot_rtc_ds3231, project_recap_handover_sistem_absensi_sidik_jari_iot_keypad_4x4, project_recap_handover_sistem_absensi_sidik_jari_iot_buzzer [EXTRACTED 1.00]
- **Three-part 3D printed casing** — project_recap_handover_sistem_absensi_sidik_jari_iot_front_shell, project_recap_handover_sistem_absensi_sidik_jari_iot_back_cover, project_recap_handover_sistem_absensi_sidik_jari_iot_din_rail_clip [EXTRACTED 1.00]

## Communities (32 total, 11 thin omitted)

### Community 0 - "pegawai.ts"
Cohesion: 0.05
Nodes (86): buatDaftarGaji(), bukaGaji(), Edit, gagal, simpanGaji(), tandaiTransfer(), prosesIzin(), ProsesIzin() (+78 more)

### Community 1 - "time.ts"
Cohesion: 0.06
Nodes (76): server-only, BuatDaftarBtn(), GajiRow, AdminGaji(), metadata, AdminIzin(), metadata, Dashboard() (+68 more)

### Community 2 - "lucide-react"
Cohesion: 0.08
Nodes (57): lucide-react, react, AbsensiEditor(), Rec, AdminAbsensi(), isDate(), Loc(), metadata (+49 more)

### Community 3 - "archive.ts"
Cohesion: 0.07
Nodes (37): jam, Koreksi, sec(), simpanAbsensi(), ArsipState, jalankanArsip(), previewArsip(), PreviewState (+29 more)

### Community 4 - "3D CAD Viewer (Hardware)"
Cohesion: 0.05
Nodes (49): 3D CAD Viewer (Three.js r128, exploded view, inspector), addCadDimension() (3D dimension lines + HTML badges), buildBackCover() (standoffs, keyholes, USB cutout, corner screws), buildDinRailSystem() (clip profile + TS35 rail 35x7.5), buildElectronics() (LCD, keypad, AS608, PCB+Wemos, USB-C), buildFrontShell(), Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout, DIM constants (1 unit = 1 mm) for casing and components (+41 more)

### Community 5 - "auth.ts"
Cohesion: 0.11
Nodes (20): next-auth, next-auth@^5.0.0-beta.32, kunciGaji(), loginId(), LoginForm(), logout(), auth, gagal (+12 more)

### Community 6 - "absen-flow.tsx"
Cohesion: 0.11
Nodes (20): leaflet, leaflet@^1.9.4, PhotoPicker(), capture(), set(), stop(), Pos, Result (+12 more)

### Community 7 - "files.ts"
Cohesion: 0.12
Nodes (22): metadata, Notifikasi(), esc(), renderNotifEmail(), safeColor(), ALLOWED, drive(), ensureFolder() (+14 more)

### Community 8 - "next"
Cohesion: 0.06
Nodes (51): next, nextConfig, AdminLayout(), GantiPasswordAwal(), metadata, HeroOrnaments(), LoginPhoto(), PageBackdrop() (+43 more)

### Community 9 - "db.ts"
Cohesion: 0.05
Nodes (64): dynamic, GET(), maxDuration, dynamic, GET, handle(), maxDuration, POST (+56 more)

### Community 10 - "TypeScript Config"
Cohesion: 0.11
Nodes (26): eslint, eslint-config-next, tailwindcss, @tailwindcss/postcss, tsx, @types/leaflet, @types/node, @types/pg (+18 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (21): exceljs, @googleapis/drive, @googleapis/gmail, pg, react-dom, react-leaflet, @react-pdf/renderer, dependencies (+13 more)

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

### Community 30 - "setup-sheet.ts"
Cohesion: 0.22
Nodes (12): bcryptjs, @googleapis/sheets, @googleapis/sheets@^18.3.0, api, colLetter(), key, main(), DEFAULT_SETTINGS (+4 more)

### Community 31 - "eslint.config.mjs"
Cohesion: 0.22
Nodes (6): @eslint/eslintrc, compat, __dirname, eslintConfig, __filename, @eslint/eslintrc@^3

### Community 34 - "pengaturan/actions.ts"
Cohesion: 0.09
Nodes (48): zod, gantiLatarLogin(), gantiLogo(), hapusLibur(), hhmm, resetLatarLogin(), resetLogo(), S (+40 more)

## Ambiguous Edges - Review These
- `Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout` → `Buzzer Aktif 3.3V (12mm) + resistor 100-220 ohm`  [AMBIGUOUS]
  3d_cad_viewer_sistem_absensi_sidik_jari_iot.html · relation: conceptually_related_to

## Knowledge Gaps
- **24 isolated node(s):** `{ GET, POST }`, `Fajar Rachma school brand identity`, `Green brand color`, `Component fit check panel (renderChecks, renderFit clearances)`, `Wemos D1 Mini, RTC DS3231 + CR2032 holder (14.7 mm), USB-C socket component dims` (+19 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 234 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `pegawai.ts`, `time.ts`, `lucide-react`, `archive.ts`, `pengaturan/actions.ts`, `auth.ts`, `absen-flow.tsx`, `files.ts`, `db.ts`, `TypeScript Config`, `dependencies`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **What connects `{ GET, POST }`, `Fajar Rachma school brand identity`, `Green brand color` to the rest of the system?**
  _24 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `pegawai.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._
- **Why does `server-only` connect `time.ts` to `pegawai.ts`, `pengaturan/actions.ts`, `archive.ts`, `auth.ts`, `files.ts`, `db.ts`, `TypeScript Config`, `dependencies`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Should `time.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.058823529411764705 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `lucide-react` to `time.ts`, `pengaturan/actions.ts`, `archive.ts`, `auth.ts`, `absen-flow.tsx`, `files.ts`, `next`, `TypeScript Config`, `dependencies`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout` and `Buzzer Aktif 3.3V (12mm) + resistor 100-220 ohm`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
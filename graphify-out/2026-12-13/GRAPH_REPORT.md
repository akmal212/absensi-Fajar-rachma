# Graph Report - absensi Fajar-rachma  (2026-12-13)

## Corpus Check
- 122 files · ~46,063 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 741 nodes · 2402 edges · 28 communities (20 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 34 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ef3426be`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- pegawai.ts
- nowParts
- absen-flow.tsx
- Editors & UI Components
- 3D CAD Viewer (Hardware)
- nowParts
- Sheets Backend & Setup
- gaji/actions.ts
- Lint & Tooling
- archive.ts
- TypeScript Config
- Maps, Excel, Drive/Gmail
- getBranding
- Google Token Script
- Device Simulator
- NPM Scripts
- School Brand Identity
- PDFKit Typings
- Casing Component Fit
- PostCSS Config
- Print Layout Mode
- NextAuth Route
- attendance.ts
- eslint.config.mjs
- load-test.mjs
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `nowParts()` - 47 edges
2. `next` - 47 edges
3. `audit()` - 35 edges
4. `lucide-react` - 35 edges
5. `listPegawai()` - 33 edges
6. `getSettings()` - 31 edges
7. `formatTanggal()` - 27 edges
8. `db` - 26 edges
9. `requireUser()` - 24 edges
10. `FormMsg()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `ESP32 Device HTTPS JSON API (pair/start, pair/status, attendance, heartbeat)` --shares_data_with--> `TODO: Complete ESP32 firmware (keypad menu, LCD UI, RTC+NTP, LittleFS, HTTP POST sync)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `Device Pairing Flow (6-digit code on LCD, admin claim, one-time token)` --shares_data_with--> `LCD 16x2 + PCF8574 I2C Backpack (0x27, 5V)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `ESP32 Device HTTPS JSON API (pair/start, pair/status, attendance, heartbeat)` --shares_data_with--> `LittleFS Offline Attendance Log (/offline_log.csv, >50k rows)`  [INFERRED]
  web/README.md → project_recap_handover_sistem_absensi_sidik_jari_iot.md
- `AreaLock()` --indirect_call--> `bukaGaji()`  [INFERRED]
  web/src/components/admin/area-lock.tsx → web/src/app/admin/gaji/actions.ts
- `PegawaiEditor()` --indirect_call--> `simpanPegawai()`  [INFERRED]
  web/src/app/admin/pegawai/editor.tsx → web/src/app/admin/pegawai/actions.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **ESP32 device API flow** — web_readme_device_pairing, web_readme_device_api, web_readme_idempotent_events, web_readme_simulate_device [EXTRACTED 1.00]
- **Fingerprint attendance device hardware stack** — project_recap_handover_sistem_absensi_sidik_jari_iot_esp32_wemos_d1_mini, project_recap_handover_sistem_absensi_sidik_jari_iot_as608_sensor, project_recap_handover_sistem_absensi_sidik_jari_iot_lcd_16x2_i2c, project_recap_handover_sistem_absensi_sidik_jari_iot_rtc_ds3231, project_recap_handover_sistem_absensi_sidik_jari_iot_keypad_4x4, project_recap_handover_sistem_absensi_sidik_jari_iot_buzzer [EXTRACTED 1.00]
- **Three-part 3D printed casing** — project_recap_handover_sistem_absensi_sidik_jari_iot_front_shell, project_recap_handover_sistem_absensi_sidik_jari_iot_back_cover, project_recap_handover_sistem_absensi_sidik_jari_iot_din_rail_clip [EXTRACTED 1.00]

## Communities (28 total, 8 thin omitted)

### Community 0 - "pegawai.ts"
Cohesion: 0.07
Nodes (64): bukaGaji(), prosesIzin(), ProsesIzin(), go(), optEmail, P, resetPassword(), safe() (+56 more)

### Community 1 - "nowParts"
Cohesion: 0.07
Nodes (75): next, nextConfig, AdminAbsensi(), isDate(), Loc(), metadata, BuatDaftarBtn(), GajiRow (+67 more)

### Community 2 - "absen-flow.tsx"
Cohesion: 0.13
Nodes (15): leaflet, leaflet@^1.9.4, AbsenFlow(), PhotoPicker(), capture(), set(), stop(), Pos (+7 more)

### Community 3 - "Editors & UI Components"
Cohesion: 0.08
Nodes (61): lucide-react, react, AbsensiEditor(), Rec, batalTransfer(), EditModal(), GajiTable(), PayModal() (+53 more)

### Community 4 - "3D CAD Viewer (Hardware)"
Cohesion: 0.05
Nodes (49): 3D CAD Viewer (Three.js r128, exploded view, inspector), addCadDimension() (3D dimension lines + HTML badges), buildBackCover() (standoffs, keyholes, USB cutout, corner screws), buildDinRailSystem() (clip profile + TS35 rail 35x7.5), buildElectronics() (LCD, keypad, AS608, PCB+Wemos, USB-C), buildFrontShell(), Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout, DIM constants (1 unit = 1 mm) for casing and components (+41 more)

### Community 5 - "nowParts"
Cohesion: 0.09
Nodes (39): zod, GET, GET, KODE, runtime, GET(), Body, Ev (+31 more)

### Community 6 - "Sheets Backend & Setup"
Cohesion: 0.08
Nodes (30): bcryptjs, @googleapis/sheets, @googleapis/sheets@^18.3.0, api, colLetter(), key, main(), Backend (+22 more)

### Community 7 - "gaji/actions.ts"
Cohesion: 0.09
Nodes (39): server-only, buatDaftarGaji(), Edit, gagal, simpanGaji(), tandaiTransfer(), Body, POST (+31 more)

### Community 8 - "Lint & Tooling"
Cohesion: 0.11
Nodes (24): eslint, eslint-config-next, tailwindcss, @tailwindcss/postcss, tsx, @types/leaflet, @types/node, @types/react (+16 more)

### Community 9 - "archive.ts"
Cohesion: 0.07
Nodes (39): ArsipState, jalankanArsip(), previewArsip(), PreviewState, ArsipPanel(), cek(), kirim(), AuditPage() (+31 more)

### Community 10 - "TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 11 - "Maps, Excel, Drive/Gmail"
Cohesion: 0.10
Nodes (21): exceljs, @googleapis/drive, @googleapis/gmail, next-auth, react-dom, react-leaflet, @react-pdf/renderer, dependencies (+13 more)

### Community 12 - "getBranding"
Cohesion: 0.07
Nodes (32): kunciGaji(), AdminLayout(), GantiPasswordAwal(), metadata, loginNip(), LoginForm(), HeroOrnaments(), PageBackdrop() (+24 more)

### Community 13 - "Google Token Script"
Cohesion: 0.22
Nodes (7): dotenv, google-auth-library, google-auth-library@^11.4.0, dotenv@^18.0.10, client, server, url

### Community 14 - "Device Simulator"
Cohesion: 0.25
Nodes (3): [cmd, ...args], d, FILE

### Community 15 - "NPM Scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, google:token, lint, setup:sheet, simulate:device, start

### Community 16 - "School Brand Identity"
Cohesion: 0.67
Nodes (3): Fajar Rachma school brand identity, Green brand color, School logo: green serif letter R in rounded frame

### Community 24 - "attendance.ts"
Cohesion: 0.12
Nodes (25): jam, Koreksi, sec(), simpanAbsensi(), BULAN, CELL, HARI, LEGEND (+17 more)

### Community 25 - "eslint.config.mjs"
Cohesion: 0.22
Nodes (6): @eslint/eslintrc, compat, __dirname, eslintConfig, __filename, @eslint/eslintrc@^3

### Community 26 - "load-test.mjs"
Cohesion: 0.33
Nodes (4): by, ms, n, t0

## Ambiguous Edges - Review These
- `Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout` → `Buzzer Aktif 3.3V (12mm) + resistor 100-220 ohm`  [AMBIGUOUS]
  3d_cad_viewer_sistem_absensi_sidik_jari_iot.html · relation: conceptually_related_to

## Knowledge Gaps
- **24 isolated node(s):** `{ GET, POST }`, `Fajar Rachma school brand identity`, `Green brand color`, `Component fit check panel (renderChecks, renderFit clearances)`, `Wemos D1 Mini, RTC DS3231 + CR2032 holder (14.7 mm), USB-C socket component dims` (+19 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 210 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `nowParts` to `pegawai.ts`, `absen-flow.tsx`, `Editors & UI Components`, `nowParts`, `gaji/actions.ts`, `Lint & Tooling`, `archive.ts`, `Maps, Excel, Drive/Gmail`, `getBranding`, `attendance.ts`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **What connects `{ GET, POST }`, `Fajar Rachma school brand identity`, `Green brand color` to the rest of the system?**
  _24 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `pegawai.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06593406593406594 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Editors & UI Components` to `pegawai.ts`, `nowParts`, `absen-flow.tsx`, `Lint & Tooling`, `Maps, Excel, Drive/Gmail`, `getBranding`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `nowParts` be split into smaller, more focused modules?**
  _Cohesion score 0.07474747474747474 - nodes in this community are weakly interconnected._
- **Why does `server-only` connect `gaji/actions.ts` to `pegawai.ts`, `nowParts`, `nowParts`, `Sheets Backend & Setup`, `Lint & Tooling`, `archive.ts`, `Maps, Excel, Drive/Gmail`, `getBranding`, `attendance.ts`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Buzzer Aktif 5V (viewer description) and 470uF elko anti-brownout` and `Buzzer Aktif 3.3V (12mm) + resistor 100-220 ohm`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
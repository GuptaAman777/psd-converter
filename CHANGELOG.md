# Changelog

All notable changes to **ImageTool** are documented in this file.

---

## [v7.6] — Dynamic Compute Switcher, Appearance Studio & Polish

### Added
- **Dynamic Hardware & CPU Compute Switcher**:
  - Dynamically detects host CPU model/core count (`bootstrap.cpu_info`) and physical Vulkan GPU names across Windows hosts.
  - Top-right hardware dock pill lets users switch globally between **Vulkan GPU** and **CPU Compute** (`compute_device`: `"gpu"` / `"cpu"`) and assign the active CPU core/thread count (`cpu_threads`).
  - Supported engines (**JaNai AI**, **Real-ESRGAN**, **Real-CUGAN**, plus Converter inline AI with Real-ESRGAN / Real-CUGAN) run multi-threaded CPU inference via `-g -1` / `ncnn.Net.opt.num_threads`.
  - Unsupported CPU engines (**Waifu2x** and **SRMD**) are automatically disabled with explanatory labels everywhere CPU Compute mode is active across Upscaler, Denoiser, and Converter inline AI.
- **Settings → Appearance Studio & Custom Colour**:
  - Dedicated **Appearance** settings sub-tab with an independent **Liquid Glass UI** master toggle (disabled by default for high-contrast opaque readability).
  - **Custom Colour** theme picker (`theme: "Custom"`, `ui_custom_color`) that automatically derives harmonious dark backgrounds, surfaces, borders, text highlights, and hover shades.
  - Collapsible **Advanced** optics section for blur/refraction/Progress HUD translucency controls.
- **Native Save As TXT Log Export**:
  - Clicking **TXT** in Settings → Activity Logs opens a native Windows Save As dialog via the pywebview desktop bridge (`nativeSaveTextFile`), defaulting cleanly on browser/fallback sessions.
- **Workflow Preset Toggle-to-Undo**:
  - Clicking an already-active Workflow Preset button (`Web WEBP`, `Archival PNG`, `PSD Layers`, `PDF Pages`) in Converter toggles it off and restores default conversion settings.

### Changed & Fixed
- **Modal Vertical Scrolling & Alignment**: Fixed vertical scrolling and max-height behavior in oversized modals (`Additional AI Model Packs`, `Queue Routing`, etc.) so headers and cards never clip off-screen on shorter viewports.
- **Clean WebView2 Shutdown (`pywebview`)**: Configured persistent WebView2 `storage_path` (`webview_cache` inside the app data directory) with `private_mode=False`, eliminating `[pywebview] Failed to delete user data folder: 'NoneType' object has no attribute 'BrowserProcessId'` warnings and `%TEMP%` folder leaks on exit.
- **Compare Viewer & Showcase Navigation**: Added scroll-wheel zoom, two-finger pinch zoom, and click-drag panning on the comparison viewer, unified showcase navigation, and updated in-app User Manual (`v7.6`).
- **Tests**: Expanded automated verification suite in `tests/test_app_suite.py` to 34 tests (including hardware CPU thread clamping, `compare_versions("7.6", "7.5")`, and engine capability checks).

---

## [v7.5] — JaNai AI Workspace, Smart Auto Detect & Multi-Batch Compare

### Added
- **JaNai AI Workspace (`Ctrl+4`)**: Native Python `ncnn` + `numpy` Manga & Illustration upscaler supporting 22 curated `SPAN`, `FDAT`, and `ESRGAN` (`2x`/`4x`) models with reflect-padded block alignment, tile overlap blending, alpha preservation, and 16-bit PNG normalization.
- **On-Demand GitHub Model Downloads**: Removed ~573 MB of static weights from the installer; all 22 JaNai weights download cleanly on demand inside **Additional AI Model Packs**.
- **MangaJaNai Auto Detect & 2-Pass Workflow Builder**: Per-file grayscale/color detection, resolution tier snapping (`1200p`–`2048p`), 5 built-in presets + persistent Custom Workflow editor, and a per-file Queue Routing Inspector modal.
- **Multi-Batch Before/After Compare & Smoothed ETA**: Retained comparison history with batch switching, auto-cleanup for removed outputs, weighted fractional EMA ETA telemetry, and an opaque/translucent Progress HUD toggle.

---

## [v7.0] — Desktop UI Modernization, Upgraded NCNN Engines & Downloadable Model Packs

- Migrated desktop UI to **Edge WebView2 + FastAPI + React 19 + Tailwind CSS v4 + Framer Motion** (`Liquid Glass` design language).
- Upgraded `upscayl-bin` (`2025-12-07`), `waifu2x-ncnn-vulkan` (`20250915`), **Real-CUGAN** SyncGap (`-c`), and **SRMD** Grain Preserve workflows.
- Added on-demand Upscayl/ESRGAN community model pack downloader (`4x-UltraSharp`, `4x-Remacri`, `Digital Art 4x`, `Uniscale Restore`, etc.).

---

## Earlier Releases ([v5.1]–[v6.x])

- Core batch Image / Photoshop `.psd` visible-layer extractor / PyMuPDF `.pdf` rasterizer, multi-engine AI Upscaler/Denoiser workers, Webtoon/Grid Image Stitcher with safe chunking, and Before/After split inspector.

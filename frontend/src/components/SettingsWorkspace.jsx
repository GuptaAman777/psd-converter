import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  RefreshCw, Trash2, Copy, RotateCcw,
  Download, Github, Rocket, Search, Keyboard, Lightbulb, SlidersHorizontal, ListOrdered
} from "lucide-react";
import {
  LIQUID_THEMES,
  APPEARANCE_DEFAULTS,
  applyThemeCssVars,
  scheduleThemeCssVars,
  buildCustomThemePalette,
  normalizeHexColor,
} from "./LiquidBackdrop";
import {
  GlassPanel,
  GlassCard,
  SettingRow,
  GlassSwitch,
  GlassSlider,
  GlassSelect,
  Button,
  SegmentedControl,
  SearchField,
} from "./GlassPrimitives";
import { apiGet, apiPost, nativeSaveTextFile, openExternalUrl } from "../api/client";

const MANUAL_SECTIONS = [
  {
    id: "quickstart",
    title: "Quick Start & Queue",
    badge: "Workflow & Controls",
    jumpTab: "converter",
    jumpLabel: "Open Workspace",
    overview:
      "Every workspace shares the same high-speed asset queue and floating HUD. Drop files or entire folders anywhere on the window to begin.",
    steps: [
      "Drag & drop images, layered PSDs, multi-page PDFs, or folders into the Queue pane (or click + Add Files / Folder).",
      "Inspect predicted output filenames (shown as badges like → image_2x.webp) in List View, or switch to Thumbnail Cards for visual triage.",
      "Uncheck items to skip them, sort by Natural (1, 2, 10), Name A–Z, File Size, or Format, and pick an Output folder at the bottom.",
      "Click the primary Start / Upscale / Denoise / Stitch button. A centered, draggable Progress HUD tracks speed, ETA, and % completion.",
    ],
    controls: [
      { name: "Drag & Drop Overlay", desc: "Supports loose files and nested folders simultaneously. Dropping while on Settings automatically switches to Converter and queues items." },
      { name: "Moveable Progress HUD", desc: "Appears dead-center; drag its top Move grip anywhere in the window. Double-click the grip or click Recenter to snap back." },
      { name: "Output Bar & Auto-open", desc: "Choose a destination folder once per workspace. Enable Auto-open to open Explorer automatically when a batch finishes." },
      { name: "Quick Full Preview", desc: "Double-click any queued row or click the eye icon to inspect full artwork with 50%–800% scroll zoom and click-drag panning." },
    ],
    tips: [
      "Use Remove Unchecked to clean skipped items without clearing your active selection.",
      "Default JPEG, WEBP, PNG, EXIF, and PDF defaults live under Settings → Preferences, while Liquid Glass, themes, and Custom Colour live under Settings → Appearance.",
    ],
  },
  {
    id: "converter",
    title: "Converter Module",
    badge: "Formats, PDF & PSD",
    jumpTab: "converter",
    jumpLabel: "Open Converter",
    overview:
      "Batch-transcodes PNG, JPEG, WEBP, BMP, GIF, TIFF, multi-page PDF, and Photoshop PSD documents with optional inline Vulkan AI upscaling.",
    steps: [
      "Pick a 1-click Workflow Preset (Web WEBP, Archival PNG, PSD Layers, PDF Pages) or customize Output Format and quality sliders manually.",
      "Configure Resize Mode (25%–200%, Custom Bounds, Match Width Auto H, or Match Height Auto W) and Resampling filter.",
      "For documents: enable Extract Multi-Page PDFs (with optional 1-indexed page ranges like 1-4, 7) or Extract Visible PSD Layers.",
      "Expand Naming, Affixes & Conflict Policy for custom prefixes/suffixes, folder tree mirroring, EXIF preservation, or Overwrite/Skip/Auto-rename rules.",
    ],
    controls: [
      { name: "Workflow Presets", desc: "Web WEBP (85% WEBP, strips EXIF), Archival PNG (Lvl 6, keeps EXIF), PSD Layers (PNG + layer folders), and PDF Pages (PNG + all pages). Click an active preset again to undo and restore defaults." },
      { name: "Alpha Matte Flattening", desc: "When outputting JPEG, BMP, or PDF, pick White, Black, Neutral Gray, or a Custom Hex matte so transparent PNG/PSD pixels never turn black." },
      { name: "PSD Layer Extraction", desc: "Creates a subfolder per PSD and skips children inside hidden parent groups automatically. Toggle Include Composite and Keep Raw Names." },
      { name: "Inline AI Super-Resolution", desc: "Optionally chains Real-ESRGAN, Real-CUGAN, Waifu2x, or SRMD right after conversion (Real-ESRGAN & Real-CUGAN also support CPU compute; check Force if needed)." },
    ],
    tips: [
      "Nearest resampling preserves crisp pixel-art edges without blurring; Lanczos gives the sharpest downscaling for photos.",
      "Subfolder Tree Mirroring recreates nested folder hierarchies inside your chosen Output directory instead of flattening all outputs into one folder.",
    ],
  },
  {
    id: "upscaler",
    title: "AI Upscaler Module",
    badge: "Neural 1x–8x",
    jumpTab: "upscaler",
    jumpLabel: "Open Upscaler",
    overview:
      "Runs local NCNN neural super-resolution accelerated by your Vulkan GPU across anime/line-art, illustrations, scanned pages, and photography.",
    steps: [
      "Select an AI Engine matching your artwork type: Real-ESRGAN, Real-CUGAN, Waifu2x, or SRMD.",
      "Pick a Model Variant and Scale Factor (2x, 3x, 4x, plus 1x denoise on Waifu2x CUnet and up to multi-pass 8x workflows).",
      "Adjust Denoise Level (if supported by the chosen engine) and SyncGap (-c) on Real-CUGAN to prevent visible seams along large tile boundaries.",
      "Optionally choose 50% SSAA or a fixed Max Width target (1080p / 1440p / 4K), then set format, suffix, and hardware tile options.",
    ],
    controls: [
      { name: "Real-ESRGAN Variants", desc: "AnimeVideo V3 (fast 2x–4x video/anime), RealESRGAN+ (4x Photo), RealESRGAN+ Anime (4x crisp lines), RealESRNet+ (4x natural), Classic ESRGAN." },
      { name: "Real-CUGAN + SyncGap (-c)", desc: "SE, Pro, and Nose variants tuned for sharp line art. SyncGap 3 (default) or 2 (ultra-precise) synchronizes tile stats to avoid grid seams." },
      { name: "50% SSAA / Target Fit", desc: "Upscales at full neural scale then applies high-precision Lanczos downsampling to 50% SSAA (razor-sharp AA) or 1920/2560/3840px max width." },
      { name: "Keep Original Format", desc: "Saves outputs in each input image's original extension automatically unless you force PNG, JPG, or WEBP." },
    ],
    tips: [
      "For noisy manga scans or compressed web images, start with Real-CUGAN SE (Denoise 0 or 3) or SRMD before raising to 4x.",
      "RealESRGAN+ Anime and AnimeVideo V3 automatically skip extra denoise selectors because noise suppression is baked into the weights.",
    ],
  },
  {
    id: "denoiser",
    title: "AI Denoiser Module",
    badge: "1x Grain Cleanup",
    jumpTab: "denoiser",
    jumpLabel: "Open Denoiser",
    overview:
      "Removes JPEG ringing, mosquito noise, and high-ISO grain at native 1x resolution while letting you blend back original natural texture.",
    steps: [
      "Choose a Denoiser AI: Waifu2x CUnet (anime/digital art), Waifu2x Upconv Photo, Real-CUGAN SE (fast), or SRMD (scans/photos).",
      "Pick a Strength level matched to artifact severity (Levels 0–3 on Waifu2x/Real-CUGAN; -1 to 10 on SRMD).",
      "Dial Grain Preserve from 100% AI down toward 60%–85% AI to blend subtle original grain back and prevent waxy skin or flat skies.",
      "Keep default _denoised suffix or customize naming, format, and conflict handling before launching.",
    ],
    controls: [
      { name: "Waifu2x CUnet / Photo", desc: "CUnet excels at clean cel-shaded lines and gradients; Upconv Photo preserves natural camera detail." },
      { name: "Real-CUGAN Fast SE", desc: "Very fast GPU 1x cleanup with Levels 1–3 for compressed screenshots, CG art, and web comics." },
      { name: "SRMD (Level -1 to 10)", desc: "Fine-grained continuous strength scaling for grainy scanned film, archival prints, and DSLR shadows." },
      { name: "Grain Preserve Slider", desc: "Alpha-blends between original noisy input and AI-cleaned output (10%–100% AI) per pixel cleanly." },
    ],
    tips: [
      "Setting Grain Preserve around 75%–85% AI gives remarkably natural photo noise reduction without sacrificing sharp micro-contrast.",
      "Running Denoiser before a separate Stitch or JPEG/WEBP export keeps compression sizes smaller because random noise no longer wastes bitrate.",
    ],
  },
  {
    id: "janai",
    title: "JaNai AI (Manga & Art)",
    badge: "SPAN / FDAT / ESRGAN",
    jumpTab: "janai",
    jumpLabel: "Open JaNai AI",
    overview:
      "Runs 22 specialized MangaJaNai V1 and IllustrationJaNai V3 NCNN models (SPAN, FDAT, ESRGAN 2x/4x) accelerated via Vulkan GPU with full CPU compute support.",
    steps: [
      "Pick a Model Family matching your artwork: FDAT (transformers for rich illustration), SPAN (ultra-fast 2x illustration), or MangaJaNai ESRGAN (2x/4x screentone & ink scans).",
      "Choose a specific Detail/Denoise or scan resolution preset (1200p–2048p). Models present in local `ncnn/` load immediately; others can be downloaded from GitHub on demand.",
      "Optionally adjust VRAM Tile Size (Auto handles large pages safely), FP16 Vulkan Compute, or 50% SSAA target scaling.",
      "Queue your artwork or manga chapters and launch.",
    ],
    controls: [
      { name: "IllustrationJaNai V3 (FDAT & SPAN)", desc: "FDAT-M / FDAT-XL transformers and compact SPAN-S models tailored for crisp anime illustrations and digital paintings." },
      { name: "MangaJaNai V1 (ESRGAN 2x/4x)", desc: "Resolution-tuned weights (1200p to 2048p) preserving halftone screentones, blacks, and speech-bubble text." },
      { name: "FP16 Vulkan & Smart Alignment", desc: "Automatically applies model-specific reflect padding (2px, 8px, 16px) and falls back to FP32 automatically if a GPU lacks FP16 compute." },
      { name: "On-Demand GitHub Downloads", desc: "Install individual packs directly inside the JaNai AI card or Model Packs manager whenever local copies are absent." },
    ],
    tips: [
      "For FDAT-XL on 4GB–6GB GPUs, keep VRAM Tile Size at Auto (0) or 256px to prevent out-of-memory errors.",
      "Match MangaJaNai 1200p–2048p weights roughly to your source page height for the cleanest screentone preservation.",
    ],
  },
  {
    id: "stitcher",
    title: "Image Stitcher Module",
    badge: "Strips & Grids",
    jumpTab: "stitcher",
    jumpLabel: "Open Stitcher",
    overview:
      "Assembles ordered batches of folders or custom image sets into seamless webtoon vertical strips, horizontal panoramas, or NxM grid sheets.",
    steps: [
      "Click Folder Tree (to auto-group every subfolder into its own stitched output) or drop chapter folders / loose images directly onto the Stitcher pane.",
      "Review live estimated output canvas dimensions & file counts per group; click any thumbnail in a group's filmstrip to preview full-res.",
      "Choose Stitch Direction (Vertical, Horizontal, or Grid 2–20 columns), Alignment, Resize Mode (e.g., Match First / Largest / Smallest), and Stacking Order.",
      "Adjust Panel Gap (negative values down to -200px overlap panels seamlessly), Outer Margin, Canvas Matte, and Output Encoding, then click Stitch.",
    ],
    controls: [
      { name: "Natural vs Alpha Sort", desc: "Natural Order keeps page_2 before page_10 cleanly; also supports Alphabetical A–Z, Modified Time, and Reverse Sequence." },
      { name: "Panel Gap & Outer Margin", desc: "Add crisp gutters (+px), overlap stitched tiles cleanly (negative px), and pad the outer canvas border uniformly (0–200px)." },
      { name: "Canvas Matte", desc: "Fill extra margins or alignment gaps with Transparent PNG alpha, White, Black, or a Custom Hex color picker." },
      { name: "Pixel Limit Safe Chunking", desc: "Automatically splits ultra-tall strips safely when dimensions exceed JPEG (65,500px) or WEBP (16,383px) encoder limits." },
    ],
    tips: [
      "For webtoon episodes split across slices, use Vertical (Top to Bottom), Match Width/Match First, Natural Order, and 0px gap.",
      "If WEBP splits tall strips into multiple parts unexpectedly and you want one unbroken image file, switch Output Format to PNG.",
    ],
  },
  {
    id: "inspector",
    title: "Compare & Preview",
    badge: "Zoom & Pan Inspector",
    jumpTab: "converter",
    jumpLabel: "Open Workspace",
    overview:
      "Inspect subtle upscaling, denoising, compression, and color-matte differences pixel-for-pixel in the Before / After Visual Inspector or Quick Preview.",
    steps: [
      "Open the inspector via Compare Before / After on a finished job capsule, the top dock Compare button, or shortcut Ctrl + B.",
      "Use the mouse scroll wheel over any spot to zoom from 50% up to 800% anchored directly under your cursor.",
      "Click and drag anywhere on the image canvas to pan both Before and After layers in lockstep.",
      "Grab the center ⇄ divider handle to sweep across Before vs After at any zoom/pan offset; double-click the divider to center it, or double-click the image to reset.",
    ],
    controls: [
      { name: "Scroll Wheel Zoom", desc: "Smooth cursor-anchored 50%–800% magnification across both Before / After Compare and Quick Full Preview." },
      { name: "Click-Drag Picture Pan", desc: "Drag the canvas freely with left-mouse button to inspect edges, eyes, typography, or film grain while zoomed." },
      { name: "Split Divider ⇄", desc: "Drag left/right independently of image pan; stage-level clipping keeps the split exact at every magnification." },
      { name: "Batch Pair Stepper", desc: "Use top ← / → buttons to step through all processed pairs from your latest batch, and Reset to snap back to 100% centered." },
    ],
    tips: [
      "Zoom to 300%–400% over fine hair, halftone dots, or text to compare Real-ESRGAN vs Real-CUGAN edge crispness.",
      "Need to compare outputs from an older batch? Queue the files again or run a single test image to populate the Compare buffer.",
    ],
  },
  {
    id: "hardware",
    title: "GPU, Shortcuts & FAQ",
    badge: "Tuning & Keys",
    jumpTab: "hardware",
    jumpLabel: "Inspect GPUs",
    overview:
      "Tune Vulkan NCNN GPU memory, threading, and TTA ensemble passes, or use keyboard shortcuts to switch tools quickly.",
    steps: [
      "Click the top-right GPU status pill (or Inspect GPUs here) to verify detected physical Vulkan GPUs and bundled AI engine binaries.",
      "Under Hardware, Threads & Naming in Upscaler/Denoiser, keep VRAM Tile Size at Auto (0) unless experiencing GPU memory pressure, then lower to 200, 100, or 64.",
      "Choose Thread Spec (-j): 1:2:2 (balanced default), 2:4:4 (fast NVMe + high VRAM), or 1:1:1 (lowest RAM/VRAM footprint).",
      "Toggle TTA 8-Pass Ensemble only for hero stills requiring maximum noise/aliasing suppression (~8× slower than single-pass).",
    ],
    controls: [
      { name: "Keyboard Shortcuts", desc: "Ctrl+1 Converter • Ctrl+2 AI Upscaler • Ctrl+3 AI Denoiser • Ctrl+4 JaNai AI • Ctrl+5 Stitcher • Ctrl+6 Settings & Manuals • Ctrl+B Before/After Compare." },
      { name: "Multi-GPU & CPU Compute Switcher", desc: "Click the top-right hardware pill (showing your active GPU or CPU name) to switch globally between Vulkan GPU and CPU Compute, and assign CPU cores/threads. Unsupported CPU models (Waifu2x & SRMD) are disabled automatically when CPU mode is active." },
      { name: "Appearance, Liquid Glass & Custom Colour", desc: "Open Settings → Appearance to toggle Liquid Glass UI On/Off (off by default), pick from 6 built-in themes or a Custom Colour with automatic dark shades, and expand Advanced optics/blur controls." },
      { name: "Activity Logs & Updates", desc: "Filter live INFO/SUCCESS/WARNING/ERROR/TERMINAL logs, click TXT for a native Save As file prompt, and check GitHub releases for GuptaAman777/psd-converter." },
    ],
    tips: [
      "If an AI upscale fails on an enormous input (>8000px), reduce VRAM Tile Size from Auto (0) down to 100 or 64 and retry.",
      "100% local & offline: zero images, PSDs, PDFs, or filenames ever leave your machine.",
    ],
  },
];

function SettingsWorkspace({
  bootstrap,
  activeTheme,
  onChangeTheme,
  onSaveSettings,
  logs,
  onClearLogs,
  onJumpToTab,
  onOpenGpuInfo,
  onOpenModelManager,
}) {
  const [subTab, setSubTab] = useState("prefs");
  const [guideIdx, setGuideIdx] = useState(0);
  const [manualQuery, setManualQuery] = useState("");
  const [logLevel, setLogLevel] = useState("ALL");
  const [logSearch, setLogSearch] = useState("");
  const [updateInfo, setUpdateInfo] = useState(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const guideScrollRef = useRef(null);

  useEffect(() => {
    const el = guideScrollRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollBy({ left: e.deltaY, behavior: "smooth" });
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [subTab]);

  useEffect(() => {
    guideScrollRef.current
      ?.querySelector(".lg-tab[data-selected]")
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [guideIdx, subTab]);

  const saved = bootstrap?.settings || {};
  const [jpegQ, setJpegQ] = useState(saved.jpeg_quality || "High");
  const [webpQ, setWebpQ] = useState(saved.webp_quality || "High");
  const [pngC, setPngC] = useState(saved.png_compression || "Normal");
  const [exifDefault, setExifDefault] = useState(saved.preserve_exif !== false);
  const [pdfDpi, setPdfDpi] = useState(saved.pdf_dpi || "150 DPI");
  const [pdfQ, setPdfQ] = useState(saved.pdf_quality || "High");
  const [confirmInstall, setConfirmInstall] = useState(saved.confirm_model_install !== false);
  const [confirmDelete, setConfirmDelete] = useState(saved.confirm_model_delete !== false);
  const [uiLiquidGlass, setUiLiquidGlass] = useState(saved.ui_liquid_glass === true);
  const [uiAppearanceAdvanced, setUiAppearanceAdvanced] = useState(
    saved.ui_liquid_glass === true && saved.ui_appearance_advanced === true
  );
  const [uiCustomColor, setUiCustomColor] = useState(
    normalizeHexColor(saved.ui_custom_color || APPEARANCE_DEFAULTS.ui_custom_color)
  );
  const [progressLiquidGlass, setProgressLiquidGlass] = useState(saved.progress_liquid_glass !== false);
  const [uiGlassBlur, setUiGlassBlur] = useState(
    typeof saved.ui_glass_blur === "number" ? saved.ui_glass_blur : APPEARANCE_DEFAULTS.ui_glass_blur
  );
  const [uiMenuBlur, setUiMenuBlur] = useState(
    typeof saved.ui_menu_blur === "number" ? saved.ui_menu_blur : APPEARANCE_DEFAULTS.ui_menu_blur
  );
  const [uiGlassBend, setUiGlassBend] = useState(
    typeof saved.ui_glass_bend === "number" ? saved.ui_glass_bend : APPEARANCE_DEFAULTS.ui_glass_bend
  );
  const [uiGlassDispersion, setUiGlassDispersion] = useState(
    typeof saved.ui_glass_dispersion === "number"
      ? saved.ui_glass_dispersion
      : APPEARANCE_DEFAULTS.ui_glass_dispersion
  );
  const [uiRimShine, setUiRimShine] = useState(
    typeof saved.ui_rim_shine === "number" ? saved.ui_rim_shine : APPEARANCE_DEFAULTS.ui_rim_shine
  );
  const [uiCornerShape, setUiCornerShape] = useState(
    saved.ui_corner_shape === "squircle" ? "squircle" : APPEARANCE_DEFAULTS.ui_corner_shape
  );
  const appearanceTimerRef = useRef(null);
  const pendingAppearanceRef = useRef({});
  const colorInputRef = useRef(null);
  const hexBadgeRef = useRef(null);
  const customBtnOrbRef = useRef(null);
  const swatchDotRefs = useRef([]);
  const liveColorRef = useRef(uiCustomColor);
  liveColorRef.current = uiCustomColor;

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (appearanceTimerRef.current) clearTimeout(appearanceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (colorInputRef.current && colorInputRef.current.value.toLowerCase() !== uiCustomColor.toLowerCase()) {
      colorInputRef.current.value = uiCustomColor;
    }
    if (hexBadgeRef.current) {
      hexBadgeRef.current.textContent = uiCustomColor;
    }
  }, [uiCustomColor]);

  useEffect(() => {
    if (!bootstrap?.settings) return;
    const s = bootstrap.settings;
    if (s.jpeg_quality) setJpegQ(s.jpeg_quality);
    if (s.webp_quality) setWebpQ(s.webp_quality);
    if (s.png_compression) setPngC(s.png_compression);
    if (typeof s.preserve_exif === "boolean") setExifDefault(s.preserve_exif);
    if (s.pdf_dpi) setPdfDpi(s.pdf_dpi);
    if (s.pdf_quality) setPdfQ(s.pdf_quality);
    if (typeof s.confirm_model_install === "boolean") setConfirmInstall(s.confirm_model_install);
    if (typeof s.confirm_model_delete === "boolean") setConfirmDelete(s.confirm_model_delete);
    if (typeof s.ui_liquid_glass === "boolean") setUiLiquidGlass(s.ui_liquid_glass);
    if (typeof s.ui_appearance_advanced === "boolean") {
      setUiAppearanceAdvanced(s.ui_liquid_glass === true && s.ui_appearance_advanced);
    }
    if (typeof s.ui_custom_color === "string") setUiCustomColor(normalizeHexColor(s.ui_custom_color));
    if (typeof s.progress_liquid_glass === "boolean") setProgressLiquidGlass(s.progress_liquid_glass);
    if (typeof s.ui_glass_blur === "number") setUiGlassBlur(s.ui_glass_blur);
    if (typeof s.ui_menu_blur === "number") setUiMenuBlur(s.ui_menu_blur);
    if (typeof s.ui_glass_bend === "number") setUiGlassBend(s.ui_glass_bend);
    if (typeof s.ui_glass_dispersion === "number") setUiGlassDispersion(s.ui_glass_dispersion);
    if (typeof s.ui_rim_shine === "number") setUiRimShine(s.ui_rim_shine);
    if (s.ui_corner_shape === "squircle" || s.ui_corner_shape === "round") {
      setUiCornerShape(s.ui_corner_shape);
    }
  }, [bootstrap?.settings]);

  const savePref = (patch) => {
    onSaveSettings(patch);
  };

  const customPalette = useMemo(() => buildCustomThemePalette(uiCustomColor), [uiCustomColor]);

  const updateAppearance = (patch, immediate = false) => {
    const nextAppearance = {
      ui_liquid_glass: uiLiquidGlass,
      ui_custom_color: uiCustomColor,
      ui_glass_blur: uiGlassBlur,
      ui_menu_blur: uiMenuBlur,
      ui_glass_bend: uiGlassBend,
      ui_glass_dispersion: uiGlassDispersion,
      ui_rim_shine: uiRimShine,
      ui_corner_shape: uiCornerShape,
      ...patch,
    };
    if ("ui_liquid_glass" in patch) setUiLiquidGlass(patch.ui_liquid_glass);
    if ("ui_appearance_advanced" in patch) setUiAppearanceAdvanced(patch.ui_appearance_advanced);
    if ("ui_custom_color" in patch) setUiCustomColor(normalizeHexColor(patch.ui_custom_color));
    if ("ui_glass_blur" in patch) setUiGlassBlur(patch.ui_glass_blur);
    if ("ui_menu_blur" in patch) setUiMenuBlur(patch.ui_menu_blur);
    if ("ui_glass_bend" in patch) setUiGlassBend(patch.ui_glass_bend);
    if ("ui_glass_dispersion" in patch) setUiGlassDispersion(patch.ui_glass_dispersion);
    if ("ui_rim_shine" in patch) setUiRimShine(patch.ui_rim_shine);
    if ("ui_corner_shape" in patch) setUiCornerShape(patch.ui_corner_shape);

    const effectiveTheme = "theme" in patch ? patch.theme : activeTheme;
    applyThemeCssVars(effectiveTheme, { ...(bootstrap?.settings || {}), ...nextAppearance });

    if (appearanceTimerRef.current) clearTimeout(appearanceTimerRef.current);
    pendingAppearanceRef.current = { ...pendingAppearanceRef.current, ...patch };
    if (immediate) {
      const mergedPatch = pendingAppearanceRef.current;
      pendingAppearanceRef.current = {};
      onSaveSettings(mergedPatch);
    } else {
      appearanceTimerRef.current = setTimeout(() => {
        appearanceTimerRef.current = null;
        const mergedPatch = pendingAppearanceRef.current;
        pendingAppearanceRef.current = {};
        if (Object.keys(mergedPatch).length > 0) {
          onSaveSettings(mergedPatch);
        }
      }, 250);
    }
  };

  const handleCustomColorChange = (rawHex) => {
    const cleanHex = normalizeHexColor(rawHex, liveColorRef.current);
    liveColorRef.current = cleanHex;

    // Update lightweight swatch/readout DOM nodes directly so dragging at 60fps
    // causes zero React re-renders across SettingsWorkspace / App.
    if (hexBadgeRef.current) hexBadgeRef.current.textContent = cleanHex;
    const pal = buildCustomThemePalette(cleanHex);
    const dotColors = [pal.bgDeep, pal.surfaceShade, pal.accent, pal.accentHover];
    swatchDotRefs.current.forEach((el, idx) => {
      if (el && dotColors[idx]) el.style.backgroundColor = dotColors[idx];
    });
    if (customBtnOrbRef.current) {
      customBtnOrbRef.current.style.background = `linear-gradient(135deg, ${pal.heroStart}, ${pal.heroEnd})`;
      customBtnOrbRef.current.style.boxShadow = `0 0 10px ${pal.accentSoft}`;
    }

    const liveSettings = {
      ...(bootstrap?.settings || {}),
      ui_liquid_glass: uiLiquidGlass,
      ui_custom_color: cleanHex,
      ui_glass_blur: uiGlassBlur,
      ui_menu_blur: uiMenuBlur,
      ui_glass_bend: uiGlassBend,
      ui_glass_dispersion: uiGlassDispersion,
      ui_rim_shine: uiRimShine,
      ui_corner_shape: uiCornerShape,
      theme: "Custom",
    };
    scheduleThemeCssVars("Custom", liveSettings);

    if (appearanceTimerRef.current) clearTimeout(appearanceTimerRef.current);
    pendingAppearanceRef.current = { ...pendingAppearanceRef.current, theme: "Custom", ui_custom_color: cleanHex };
    appearanceTimerRef.current = setTimeout(() => {
      appearanceTimerRef.current = null;
      const mergedPatch = pendingAppearanceRef.current;
      pendingAppearanceRef.current = {};
      setUiCustomColor(cleanHex);
      if (activeTheme !== "Custom") {
        onChangeTheme("Custom");
      }
      onSaveSettings(mergedPatch);
    }, 300);
  };

  const resetAppearance = () => {
    updateAppearance(APPEARANCE_DEFAULTS, true);
  };

  const checkUpdates = async () => {
    setCheckingUpdates(true);
    try {
      const res = await apiGet("/api/updates/check");
      if (mountedRef.current) setUpdateInfo(res);
    } catch (e) {
      if (mountedRef.current) setUpdateInfo({ error: e.message });
    } finally {
      if (mountedRef.current) setCheckingUpdates(false);
    }
  };

  useEffect(() => {
    if (subTab === "updates" && !updateInfo) {
      checkUpdates();
    }
  }, [subTab]);

  const filteredLogs = (logs || []).filter((l) => {
    if (logLevel !== "ALL" && l.level !== logLevel) return false;
    if (logSearch.trim()) {
      const q = logSearch.trim().toLowerCase();
      return (
        String(l.message || "").toLowerCase().includes(q) ||
        String(l.level || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const [txtSavedNotice, setTxtSavedNotice] = useState(false);

  const exportLogsTxt = async () => {
    const content = filteredLogs.map((l) => `[${l.timestamp}] [${l.level}] ${l.message}`).join("\n");
    const res = await nativeSaveTextFile(content, "imagetool_logs.txt");
    if (res?.saved) {
      setTxtSavedNotice(true);
      setTimeout(() => setTxtSavedNotice(false), 2000);
    }
  };

  const matchedManualIndices = useMemo(() => {
    const q = manualQuery.trim().toLowerCase();
    if (!q) return new Set(MANUAL_SECTIONS.map((_, i) => i));
    const hits = new Set();
    MANUAL_SECTIONS.forEach((sec, idx) => {
      const hay = [
        sec.title,
        sec.badge,
        sec.overview,
        ...sec.steps,
        ...sec.controls.flatMap((c) => [c.name, c.desc]),
        ...sec.tips,
      ]
        .join(" ")
        .toLowerCase();
      if (hay.includes(q)) hits.add(idx);
    });
    return hits;
  }, [manualQuery]);

  useEffect(() => {
    if (manualQuery.trim() && !matchedManualIndices.has(guideIdx) && matchedManualIndices.size > 0) {
      setGuideIdx(Array.from(matchedManualIndices)[0]);
    }
  }, [manualQuery, matchedManualIndices, guideIdx]);

  const activeGuide = MANUAL_SECTIONS[guideIdx] || MANUAL_SECTIONS[0];

  return (
    <GlassPanel className="p-3 sm:p-5 lg:h-full flex flex-col gap-3 sm:gap-4">
      {/* Sub-navigation Segmented Control */}
      <div className="no-scrollbar overflow-x-auto lg:overflow-visible max-w-full py-1 px-1">
        <SegmentedControl
          aria-label="Settings section"
          value={subTab}
          onValueChange={setSubTab}
          items={[
            { value: "prefs", label: "Preferences" },
            { value: "appearance", label: "Appearance" },
            { value: "updates", label: "Updates" },
            { value: "logs", label: "Activity Logs" },
            { value: "about", label: "Manual & About" },
          ]}
          style={{
            "--lg-tab-width": "clamp(84px, 10.5vw, 134px)",
            "--lg-thumb-inset": "2px",
            "--lg-lens-grow-x": "14px",
            "--lg-lens-grow-y": "10px",
          }}
        />
      </div>

      {/* Body */}
      <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1 space-y-3 sm:space-y-3.5">
        {subTab === "appearance" && (
          <>
            <GlassCard
              title="Liquid Glass UI"
              badge={uiLiquidGlass ? "On" : "Off"}
              rightHeader={
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<RotateCcw />}
                  onClick={resetAppearance}
                >
                  Reset Defaults
                </Button>
              }
            >
              <div className="space-y-2.5">
                <GlassSwitch
                  checked={uiLiquidGlass}
                  onChange={(val) => {
                    if (!val) {
                      updateAppearance(
                        { ui_liquid_glass: false, ui_appearance_advanced: false },
                        true
                      );
                    } else {
                      updateAppearance({ ui_liquid_glass: true }, true);
                    }
                  }}
                  label="Enable Liquid Glass Across Whole UI"
                  sublabel="Applies frosted translucency, light bending & specular rims across panels, menus, dock & controls (off by default)"
                />
                <div className="pt-2.5 border-t border-white/10">
                  <GlassSwitch
                    checked={uiLiquidGlass && uiAppearanceAdvanced}
                    disabled={!uiLiquidGlass}
                    onChange={(val) => {
                      if (!uiLiquidGlass) return;
                      updateAppearance({ ui_appearance_advanced: val }, true);
                    }}
                    label="Advanced"
                    sublabel={
                      uiLiquidGlass
                        ? "Show fine-tuned glass blur, light bend, dispersion, rim shine, corner style & progress HUD controls"
                        : "Enable Liquid Glass UI above to unlock advanced glass optics & effects"
                    }
                  />
                </div>
              </div>
            </GlassCard>

            <GlassCard
              title="Color Themes"
              badge={activeTheme === "Custom" ? `Custom (${customPalette.accent.toUpperCase()})` : activeTheme}
            >
              <div
                role="radiogroup"
                aria-label="Color themes"
                className="flex flex-wrap gap-2 py-1"
              >
                {[
                  ...Object.entries(LIQUID_THEMES).map(([name, pal]) => ({
                    value: name,
                    label: name,
                    start: pal.heroStart || pal.accentHover,
                    end: pal.heroEnd || pal.accent,
                    glow: pal.accentSoft,
                    accent: pal.accent,
                  })),
                  {
                    value: "Custom",
                    label: "Custom Colour",
                    start: customPalette.heroStart,
                    end: customPalette.heroEnd,
                    glow: customPalette.accentSoft,
                    accent: customPalette.accent,
                  },
                ].map((opt) => {
                  const selected = activeTheme === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-theme-choice={opt.value}
                      onClick={() => onChangeTheme(opt.value)}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-[12px] font-medium transition-colors cursor-pointer border ${
                        selected
                          ? "bg-white/[0.14] text-white border-white/35 shadow-sm"
                          : "bg-white/[0.04] text-white/75 border-white/10 hover:bg-white/[0.09] hover:text-white hover:border-white/20"
                      }`}
                      style={
                        selected
                          ? {
                              boxShadow: `0 0 0 1px ${opt.accent}55, 0 4px 14px ${opt.glow}`,
                            }
                          : undefined
                      }
                    >
                      <span
                        ref={opt.value === "Custom" ? customBtnOrbRef : undefined}
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/35"
                        style={{
                          background: `linear-gradient(135deg, ${opt.start}, ${opt.end})`,
                          boxShadow: `0 0 10px ${opt.glow}`,
                        }}
                      />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2.5 mt-1 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-white/90">Custom Colour</div>
                  <div className="text-[10.5px] text-white/50">
                    Pick any colour — background, surface &amp; hover shades adapt automatically
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div
                    className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-full bg-white/[0.04] border border-white/10"
                    title="Auto-generated theme shades"
                  >
                    {[
                      { c: customPalette.bgDeep, title: "Deep Background" },
                      { c: customPalette.surfaceShade, title: "Card Surface" },
                      { c: customPalette.accent, title: "Primary Accent" },
                      { c: customPalette.accentHover, title: "Highlight Shade" },
                    ].map((swatch, idx) => (
                      <span
                        key={idx}
                        ref={(el) => { swatchDotRefs.current[idx] = el; }}
                        title={swatch.title}
                        className="w-3 h-3 rounded-full border border-white/25"
                        style={{ backgroundColor: swatch.c }}
                      />
                    ))}
                  </div>

                  <span
                    ref={hexBadgeRef}
                    className="text-[11px] font-mono uppercase text-white/75 px-2 py-1 rounded-lg bg-white/[0.05] border border-white/10 tabular-nums"
                  >
                    {uiCustomColor}
                  </span>

                  <input
                    ref={colorInputRef}
                    type="color"
                    aria-label="Pick custom colour"
                    data-testid="custom-color-picker"
                    className="swatch-picker w-8 h-8 shrink-0"
                    defaultValue={uiCustomColor}
                    onChange={(e) => handleCustomColorChange(e.target.value)}
                  />
                </div>
              </div>
            </GlassCard>

            {uiLiquidGlass && uiAppearanceAdvanced && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <GlassCard
                title="Liquid Glass Optics"
                badge="Live"
              >
                <div className="space-y-2.5">
                <SettingRow label="Panel Blur">
                  <div className="flex items-center gap-2.5">
                    <GlassSlider
                      label="Panel Blur"
                      value={uiGlassBlur}
                      min={2}
                      max={18}
                      step={1}
                      disabled={!uiLiquidGlass}
                      onChange={(v) => updateAppearance({ ui_glass_blur: v })}
                    />
                    <span className="text-[11px] font-mono text-white/65 w-11 text-right tabular-nums shrink-0">
                      {uiGlassBlur}px
                    </span>
                  </div>
                </SettingRow>
                <SettingRow label="Menu Blur">
                  <div className="flex items-center gap-2.5">
                    <GlassSlider
                      label="Menu Blur"
                      value={uiMenuBlur}
                      min={2}
                      max={20}
                      step={1}
                      disabled={!uiLiquidGlass}
                      onChange={(v) => updateAppearance({ ui_menu_blur: v })}
                    />
                    <span className="text-[11px] font-mono text-white/65 w-11 text-right tabular-nums shrink-0">
                      {uiMenuBlur}px
                    </span>
                  </div>
                </SettingRow>
                <SettingRow label="Light Bend">
                  <div className="flex items-center gap-2.5">
                    <GlassSlider
                      label="Light Bend"
                      value={uiGlassBend}
                      min={0}
                      max={6}
                      step={0.2}
                      disabled={!uiLiquidGlass}
                      onChange={(v) => updateAppearance({ ui_glass_bend: Number(v.toFixed(1)) })}
                    />
                    <span className="text-[11px] font-mono text-white/65 w-11 text-right tabular-nums shrink-0">
                      {uiGlassBend.toFixed(1)}
                    </span>
                  </div>
                </SettingRow>
                <SettingRow label="Dispersion">
                  <div className="flex items-center gap-2.5">
                    <GlassSlider
                      label="Dispersion"
                      value={uiGlassDispersion}
                      min={0}
                      max={3}
                      step={0.1}
                      disabled={!uiLiquidGlass}
                      onChange={(v) => updateAppearance({ ui_glass_dispersion: Number(v.toFixed(1)) })}
                    />
                    <span className="text-[11px] font-mono text-white/65 w-11 text-right tabular-nums shrink-0">
                      {uiGlassDispersion.toFixed(1)}
                    </span>
                  </div>
                </SettingRow>
                <SettingRow label="Rim Shine">
                  <div className="flex items-center gap-2.5">
                    <GlassSlider
                      label="Rim Shine"
                      value={uiRimShine}
                      min={0.1}
                      max={1}
                      step={0.02}
                      disabled={!uiLiquidGlass}
                      onChange={(v) => updateAppearance({ ui_rim_shine: Number(v.toFixed(2)) })}
                    />
                    <span className="text-[11px] font-mono text-white/65 w-11 text-right tabular-nums shrink-0">
                      {Math.round(uiRimShine * 100)}%
                    </span>
                  </div>
                </SettingRow>
                </div>
              </GlassCard>

              <GlassCard title="Surface Style & Effects">
                <SettingRow label="Corner Style">
                  <GlassSelect
                    label="Corner Style"
                    value={uiCornerShape}
                    onValueChange={(v) => updateAppearance({ ui_corner_shape: v }, true)}
                    items={[
                      { value: "round", label: "Rounded Curve (Default)" },
                      { value: "squircle", label: "Apple Squircle" },
                    ]}
                  />
                </SettingRow>
                <div className="pt-2 border-t border-white/10">
                  <GlassSwitch
                    checked={progressLiquidGlass}
                    disabled={!uiLiquidGlass}
                    onChange={(val) => {
                      setProgressLiquidGlass(val);
                      savePref({ progress_liquid_glass: val });
                    }}
                    label="Progress Bar Liquid Glass Effect"
                    sublabel="Use translucent frosted glass on floating progress & completion cards (requires Liquid Glass UI)"
                  />
                </div>
              </GlassCard>
            </div>
            )}
          </>
        )}

        {subTab === "prefs" && (
          <>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <GlassCard title="Default Image Encoding">
                <SettingRow label="JPEG Preset">
                  <GlassSelect
                    label="JPEG Preset"
                    value={jpegQ}
                    onValueChange={(v) => {
                      setJpegQ(v);
                      savePref({ jpeg_quality: v });
                    }}
                    items={["Maximum", "High", "Medium", "Low"].map((v) => ({ value: v, label: v }))}
                  />
                </SettingRow>
                <SettingRow label="WEBP Preset">
                  <GlassSelect
                    label="WEBP Preset"
                    value={webpQ}
                    onValueChange={(v) => {
                      setWebpQ(v);
                      savePref({ webp_quality: v });
                    }}
                    items={["Maximum", "High", "Medium", "Low"].map((v) => ({ value: v, label: v }))}
                  />
                </SettingRow>
                <SettingRow label="PNG Compress">
                  <GlassSelect
                    label="PNG Compress"
                    value={pngC}
                    onValueChange={(v) => {
                      setPngC(v);
                      savePref({ png_compression: v });
                    }}
                    items={["Maximum", "Normal", "Fast", "None"].map((v) => ({ value: v, label: v }))}
                  />
                </SettingRow>
                <GlassSwitch
                  checked={exifDefault}
                  onChange={(val) => {
                    setExifDefault(val);
                    savePref({ preserve_exif: val });
                  }}
                  label="Auto-Orient & Preserve EXIF by Default"
                />
              </GlassCard>

              <GlassCard title="PDF Rasterizer Defaults">
                <SettingRow label="PDF DPI">
                  <GlassSelect
                    label="PDF DPI"
                    value={pdfDpi}
                    onValueChange={(v) => {
                      setPdfDpi(v);
                      savePref({ pdf_dpi: v });
                    }}
                    items={["72 DPI", "150 DPI", "300 DPI", "600 DPI"].map((v) => ({ value: v, label: v }))}
                  />
                </SettingRow>
                <SettingRow label="PDF Quality">
                  <GlassSelect
                    label="PDF Quality"
                    value={pdfQ}
                    onValueChange={(v) => {
                      setPdfQ(v);
                      savePref({ pdf_quality: v });
                    }}
                    items={["High", "Medium", "Low"].map((v) => ({ value: v, label: v }))}
                  />
                </SettingRow>
              </GlassCard>
            </div>

            {onOpenModelManager && (
              <GlassCard
                title="Downloadable AI Model Packs & Confirmations"
                rightHeader={
                  <Button
                    size="sm"
                    variant="filled"
                    icon={<Download />}
                    onClick={onOpenModelManager}
                  >
                    Manage Extra Models
                  </Button>
                }
              >
                <div className="text-[12px] text-white/70 leading-relaxed">
                  Download optional NCNN models on demand (4x-UltraSharp, 4x-Remacri, Digital Art 4x, 4x-Nomos8kSC,
                  Real-ESRGAN General v3, 4x-NMKD Siax, Uniscale Restore) directly into your local models folder for instant use in
                  the AI Upscaler and Converter.{" "}
                  <span className="text-white font-semibold">
                    {(bootstrap?.model_catalog || []).filter((m) => m.installed).length} of{" "}
                    {(bootstrap?.model_catalog || []).length} optional packs currently installed.
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/10">
                  <GlassSwitch
                    checked={confirmInstall}
                    onChange={(val) => {
                      setConfirmInstall(val);
                      savePref({ confirm_model_install: val });
                    }}
                    label="Confirm Before Installing Models"
                    sublabel="Show confirmation prompt when downloading"
                  />
                  <GlassSwitch
                    checked={confirmDelete}
                    onChange={(val) => {
                      setConfirmDelete(val);
                      savePref({ confirm_model_delete: val });
                    }}
                    label="Confirm Before Deleting Models"
                    sublabel="Show confirmation prompt when removing"
                  />
                </div>
              </GlassCard>
            )}
          </>
        )}

        {subTab === "updates" && (
          <GlassCard title="Software Updates & GitHub Releases">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-[14px] font-bold text-white">
                  Current Version: v{bootstrap?.version}
                </div>
                <div className="text-[12px] text-white/60 mt-0.5">
                  {checkingUpdates
                    ? "Checking GuptaAman777/psd-converter releases..."
                    : updateInfo?.update_available
                    ? `Update available: v${updateInfo.latest_version}`
                    : `Latest on GitHub: v${updateInfo?.latest_version || bootstrap?.version} (Up to date)`}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="filled"
                  loading={checkingUpdates}
                  icon={<RefreshCw />}
                  onClick={checkUpdates}
                >
                  Check Now
                </Button>
                <Button
                  size="sm"
                  onClick={() => openExternalUrl("https://github.com/GuptaAman777/psd-converter/releases")}
                >
                  Open Releases
                </Button>
              </div>
            </div>

            {updateInfo?.release_notes && (
              <pre className="rounded-2xl bg-black/40 border border-white/10 p-3.5 text-[12px] text-white/75 whitespace-pre-wrap max-h-64 overflow-y-auto font-mono">
                {updateInfo.release_notes}
              </pre>
            )}
          </GlassCard>
        )}

        {subTab === "logs" && (
          <GlassCard title="Streaming Activity Console">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="no-scrollbar overflow-x-auto max-w-full">
                <SegmentedControl
                  aria-label="Filter log level"
                  size="sm"
                  value={logLevel}
                  onValueChange={setLogLevel}
                  items={["ALL", "INFO", "SUCCESS", "WARNING", "ERROR", "TERMINAL"].map((lvl) => ({
                    value: lvl,
                    label: lvl,
                  }))}
                  style={{ "--lg-tab-width": "72px" }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SearchField
                  aria-label="Search logs"
                  size="sm"
                  placeholder="Search logs..."
                  value={logSearch}
                  onValueChange={setLogSearch}
                  className="w-44"
                />
                <Button
                  size="sm"
                  icon={<Copy />}
                  onClick={() => navigator.clipboard?.writeText(filteredLogs.map((l) => `[${l.timestamp}] [${l.level}] ${l.message}`).join("\n"))}
                >
                  Copy
                </Button>
                <Button
                  size="sm"
                  icon={<Download />}
                  onClick={exportLogsTxt}
                >
                  {txtSavedNotice ? "Saved" : "TXT"}
                </Button>
                <Button
                  size="sm"
                  destructive
                  icon={<Trash2 />}
                  onClick={() => {
                    apiPost("/api/logs/clear", {});
                    onClearLogs();
                  }}
                >
                  Clear
                </Button>
              </div>
            </div>

            <div className="rounded-2xl bg-black/45 border border-white/10 p-3 h-80 overflow-y-auto font-mono text-[11.5px] space-y-1">
              {filteredLogs.length === 0 ? (
                <div className="text-white/40 py-10 text-center">No log events match filter.</div>
              ) : (
                filteredLogs.map((l, i) => (
                  <div key={i} className="leading-snug">
                    <span className="text-white/40">[{l.timestamp}]</span>{" "}
                    <span
                      className={`font-bold ${
                        l.level === "ERROR"
                          ? "text-rose-400"
                          : l.level === "WARNING"
                          ? "text-amber-300"
                          : l.level === "SUCCESS"
                          ? "text-emerald-400"
                          : "text-sky-300"
                      }`}
                    >
                      [{l.level}]
                    </span>{" "}
                    <span className="text-white/85">{l.message}</span>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        )}

        {subTab === "about" && (
          <>
            <GlassCard>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[20px] font-extrabold text-white tracking-tight">
                      ImageTool — PSD & AI Image Suite
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--accent)] text-white">
                      v{bootstrap?.version}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-white/70 leading-relaxed">
                    Open-source desktop batch image processor from{" "}
                    <span className="text-white font-semibold">GuptaAman777/psd-converter</span>. Combines Photoshop{" "}
                    <code>.psd</code> layer extraction, multi-page <code>.pdf</code> rasterization, GPU-accelerated
                    Vulkan NCNN AI Super-Resolution & Denoising, strip/grid image stitching, and split-screen visual
                    comparison inside a hardware-accelerated desktop interface.
                  </p>
                  <div className="text-[14px] font-bold text-white pt-1">Made by GuptaAman777</div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    icon={<Github />}
                    onClick={() => openExternalUrl("https://github.com/GuptaAman777/psd-converter")}
                  >
                    Repository
                  </Button>
                  <Button
                    size="sm"
                    icon={<Rocket />}
                    onClick={() => openExternalUrl("https://github.com/GuptaAman777/psd-converter/releases")}
                  >
                    Releases (v5.1–v7.6)
                  </Button>
                  <Button
                    size="sm"
                    variant="filled"
                    onClick={() => openExternalUrl("https://github.com/GuptaAman777")}
                  >
                    @GuptaAman777
                  </Button>
                </div>
              </div>
            </GlassCard>

            <GlassCard title="Project Architecture & Stack">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12px]">
                <div className="rounded-xl bg-black/25 border border-white/10 p-3">
                  <div className="font-bold text-[var(--accent-hover)] mb-1">GPU UI & Server</div>
                  <div className="text-white/75">
                    React 19 • Vite • Tailwind CSS v4 • Framer Motion • Edge WebView2 GPU • FastAPI
                  </div>
                </div>
                <div className="rounded-xl bg-black/25 border border-white/10 p-3">
                  <div className="font-bold text-[var(--accent-hover)] mb-1">Neural NCNN Engines</div>
                  <div className="text-white/75">
                    Real-ESRGAN (x4plus, AnimeVideoV3) • Real-CUGAN • Waifu2x • SRMD • MangaJaNai / IllustrationJaNai (FDAT, SPAN)
                  </div>
                </div>
                <div className="rounded-xl bg-black/25 border border-white/10 p-3">
                  <div className="font-bold text-[var(--accent-hover)] mb-1">Imaging Core</div>
                  <div className="text-white/75">
                    Python 3.13 • Pillow • ncnn • numpy • psd-tools • PyMuPDF • psutil
                  </div>
                </div>
              </div>
            </GlassCard>

            <GlassCard
              title="Manuals & User Guide"
              rightHeader={
                <SearchField
                  aria-label="Search manual"
                  size="sm"
                  placeholder="Search manual..."
                  value={manualQuery}
                  onValueChange={setManualQuery}
                  className="w-44 sm:w-56"
                />
              }
            >
              <div
                ref={guideScrollRef}
                className="no-scrollbar overflow-x-auto py-3 px-2 -mx-1 mb-1"
              >
                <div className="inline-flex min-w-full justify-start sm:justify-center px-2">
                  <SegmentedControl
                    aria-label="Manual sections"
                    size="md"
                    value={activeGuide.id}
                    onValueChange={(id) => {
                      const nextIdx = MANUAL_SECTIONS.findIndex((s) => s.id === id);
                      if (nextIdx >= 0) setGuideIdx(nextIdx);
                    }}
                    items={MANUAL_SECTIONS.map((m, idx) => ({
                      value: m.id,
                      label: (
                        <span className={`truncate px-1 ${!matchedManualIndices.has(idx) ? "opacity-35" : ""}`}>
                          {m.title}
                        </span>
                      ),
                    }))}
                    style={{
                      "--lg-tab-width": "clamp(150px, 14vw, 174px)",
                      "--lg-thumb-inset": "2px",
                      "--lg-lens-grow-x": "18px",
                      "--lg-lens-grow-y": "12px",
                    }}
                  />
                </div>
              </div>

              {manualQuery.trim() && matchedManualIndices.size === 0 ? (
                <div className="rounded-2xl bg-black/30 border border-white/10 p-5 text-center text-[12.5px] text-white/55">
                  No manual sections matched &ldquo;{manualQuery}&rdquo;. Try keywords like{" "}
                  <span className="text-white/80 font-semibold">SSAA</span>,{" "}
                  <span className="text-white/80 font-semibold">PSD</span>,{" "}
                  <span className="text-white/80 font-semibold">zoom</span>, or{" "}
                  <span className="text-white/80 font-semibold">Ctrl</span>.
                </div>
              ) : (
                <div className="rounded-2xl bg-black/30 border border-white/10 p-3.5 sm:p-5 space-y-4">
                  {/* Section Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15.5px] sm:text-[16px] font-bold text-white">{activeGuide.title}</span>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-hover)] border border-white/10">
                          {activeGuide.badge}
                        </span>
                      </div>
                      <p className="text-[12px] sm:text-[12.5px] text-white/75 mt-1.5 leading-relaxed">
                        {activeGuide.overview}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="filled"
                      onClick={() => {
                        if (activeGuide.jumpTab === "hardware") onOpenGpuInfo();
                        else onJumpToTab(activeGuide.jumpTab);
                      }}
                      className="shrink-0 self-start sm:self-center"
                    >
                      {activeGuide.jumpLabel || "Open"}
                    </Button>
                  </div>

                  {/* Step-by-Step Workflow + Key Controls Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[var(--accent-hover)]">
                        <ListOrdered className="w-3.5 h-3.5" />
                        <span>Step-by-Step Workflow</span>
                      </div>
                      <div className="space-y-2">
                        {activeGuide.steps.map((step, i) => (
                          <div
                            key={i}
                            className="flex items-start gap-2.5 rounded-xl bg-white/[0.04] border border-white/[0.07] p-2.5 text-[12px] text-white/85 leading-relaxed"
                          >
                            <span className="w-5 h-5 rounded-full bg-[var(--accent)] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {i + 1}
                            </span>
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[var(--accent-hover)]">
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Parameters & Options Reference</span>
                      </div>
                      <div className="space-y-2">
                        {activeGuide.controls.map((ctrl) => (
                          <div
                            key={ctrl.name}
                            className="rounded-xl bg-white/[0.04] border border-white/[0.07] p-2.5"
                          >
                            <div className="text-[12px] font-bold text-white">{ctrl.name}</div>
                            <div className="text-[11.5px] text-white/70 mt-0.5 leading-relaxed">{ctrl.desc}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Pro Tips & Keyboard Shortcuts Strip */}
                  <div className="rounded-xl bg-[var(--accent-soft)]/50 border border-[var(--accent)]/25 p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-hover)]">
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>Pro Tips & Troubleshooting</span>
                    </div>
                    <ul className="space-y-1 text-[11.5px] text-white/80 list-disc pl-4">
                      {activeGuide.tips.map((tip, i) => (
                        <li key={i} className="leading-relaxed">{tip}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Always-handy Global Shortcut Strip */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-white/65 border-t border-white/10">
                    <span className="flex items-center gap-1 font-semibold text-white/80">
                      <Keyboard className="w-3.5 h-3.5 text-[var(--accent-hover)]" /> Shortcuts:
                    </span>
                    {[
                      ["Ctrl+1", "Converter"],
                      ["Ctrl+2", "Upscaler"],
                      ["Ctrl+3", "Denoiser"],
                      ["Ctrl+4", "JaNai AI"],
                      ["Ctrl+5", "Stitcher"],
                      ["Ctrl+6", "Settings"],
                      ["Ctrl+B", "Compare"],
                    ].map(([k, lbl]) => (
                      <span
                        key={k}
                        className="px-2 py-0.5 rounded-md bg-white/[0.07] border border-white/10 text-white/80"
                      >
                        <code className="font-bold text-[var(--accent-hover)]">{k}</code> {lbl}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </GlassCard>
          </>
        )}
      </div>
    </GlassPanel>
  );
}

export default React.memo(SettingsWorkspace);

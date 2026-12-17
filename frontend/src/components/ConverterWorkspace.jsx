import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, Globe, Archive, Layers, FileText, Check } from "lucide-react";
import {
  GlassPanel,
  GlassCard,
  CollapsibleGlassCard,
  SettingRow,
  GlassSwitch,
  GlassSlider,
  GlassSelect,
  GlassInput,
  Button,
  Checkbox,
} from "./GlassPrimitives";
import {
  buildComputeDeviceItems,
  buildComputeEngineItems,
  CPU_UNSUPPORTED_UPSCALER_ENGINES,
  getGroupedModelOptions,
} from "../utils/aiModels";

const ESRGAN_STYLES = [
  { label: "AnimeVideo V3 (2x/3x/4x)", value: "realesr-animevideov3" },
  { label: "RealESRGAN+ (4x Photo)", value: "realesrgan-x4plus" },
  { label: "RealESRGAN+ Anime (4x Anime)", value: "realesrgan-x4plus-anime" },
  { label: "RealESRNet+ (4x Natural)", value: "realesrnet-x4plus" },
  { label: "Classic ESRGAN (4x)", value: "esrgan-x4" },
];

const WAIFU_STYLES = [
  { label: "CUnet (Best Quality)", value: "models-cunet" },
  { label: "Upconv (Anime/Art)", value: "models-upconv_7_anime_style_art_rgb" },
  { label: "Upconv (Photo)", value: "models-upconv_7_photo" },
];

const CUGAN_STYLES = [
  { label: "SE (Standard)", value: "models-se" },
  { label: "Pro (Advanced)", value: "models-pro" },
  { label: "Nose (Retain Details)", value: "models-nose" },
];

function ConverterWorkspace({
  bootstrap,
  selectedCount,
  outputDir,
  isBusy,
  onStart,
  onPreviewRuleChange,
}) {
  const saved = bootstrap?.settings || {};
  const qMap = { Maximum: 95, High: 85, Medium: 70, Low: 50 };
  const cMap = { None: 0, Fast: 1, Normal: 6, Maximum: 9 };

  const [activePreset, setActivePreset] = useState("");
  const [outputFormat, setOutputFormat] = useState("PNG");
  const [jpegQuality, setJpegQuality] = useState(qMap[saved.jpeg_quality] || 85);
  const [webpQuality, setWebpQuality] = useState(qMap[saved.webp_quality] || 85);
  const [webpLossless, setWebpLossless] = useState(false);
  const [pngCompression, setPngCompression] = useState(cMap[saved.png_compression] ?? 6);
  const [alphaChoice, setAlphaChoice] = useState("White");
  const [alphaHex, setAlphaHex] = useState("#FFFFFF");

  const [resizePreset, setResizePreset] = useState("Original (100%)");
  const [customMaxW, setCustomMaxW] = useState("");
  const [customMaxH, setCustomMaxH] = useState("");
  const [resampleFilter, setResampleFilter] = useState("lanczos");

  const [pdfExtractAll, setPdfExtractAll] = useState(false);
  const [pdfPageRange, setPdfPageRange] = useState("");
  const [psdExtractLayers, setPsdExtractLayers] = useState(false);
  const [psdIncludeComposite, setPsdIncludeComposite] = useState(true);
  const [psdRawNames, setPsdRawNames] = useState(false);

  const [enableUpscale, setEnableUpscale] = useState(false);
  const [forceUpscale, setForceUpscale] = useState(false);
  const [upscaleModel, setUpscaleModel] = useState("realesr");
  const [upscaleStyle, setUpscaleStyle] = useState("realesr-animevideov3");
  const [upscaleScale, setUpscaleScale] = useState("2x");
  const [upscaleNoise, setUpscaleNoise] = useState(-1);
  const [upscaleTile, setUpscaleTile] = useState("Auto (0)");
  const globalComputeMode = bootstrap
    ? bootstrap.settings?.compute_device === "cpu" || !bootstrap.vulkan_support
      ? "cpu"
      : "gpu"
    : "gpu";
  const [upscaleGpu, setUpscaleGpu] = useState(
    globalComputeMode === "cpu" ? "-1" : "auto"
  );
  const [upscaleTta, setUpscaleTta] = useState(false);

  const [prefix, setPrefix] = useState("");
  const [suffix, setSuffix] = useState("");
  const [conflictPolicy, setConflictPolicy] = useState("overwrite");
  const [preserveExif, setPreserveExif] = useState(saved.preserve_exif !== false);
  const [mirrorFolders, setMirrorFolders] = useState(false);

  // Sync saved Settings encoding/EXIF defaults once async /api/bootstrap resolves or Settings change
  const lastSettingsJson = useRef("");
  useEffect(() => {
    if (!bootstrap?.settings) return;
    const serialized = JSON.stringify(bootstrap.settings);
    if (serialized === lastSettingsJson.current) return;
    lastSettingsJson.current = serialized;
    const s = bootstrap.settings;
    if (s.jpeg_quality && qMap[s.jpeg_quality] != null) setJpegQuality(qMap[s.jpeg_quality]);
    if (s.webp_quality && qMap[s.webp_quality] != null) setWebpQuality(qMap[s.webp_quality]);
    if (s.png_compression && cMap[s.png_compression] != null) setPngCompression(cMap[s.png_compression]);
    if (typeof s.preserve_exif === "boolean") setPreserveExif(s.preserve_exif);
  }, [bootstrap?.settings]);

  useEffect(() => {
    onPreviewRuleChange({ suffix: suffix.trim(), ext: outputFormat.toLowerCase() });
  }, [suffix, outputFormat, onPreviewRuleChange]);

  const lastGlobalCompute = useRef(bootstrap ? globalComputeMode : null);
  useEffect(() => {
    if (!bootstrap) return;
    if (globalComputeMode !== lastGlobalCompute.current) {
      lastGlobalCompute.current = globalComputeMode;
      setUpscaleGpu(globalComputeMode === "cpu" ? "-1" : "auto");
    }
  }, [bootstrap, globalComputeMode]);

  const inlineCpuMode = upscaleGpu === "-1" || (upscaleGpu === "auto" && globalComputeMode === "cpu");
  const inlineCpuUnsupported =
    enableUpscale && ["PNG", "JPEG", "WEBP"].includes(outputFormat) && inlineCpuMode && CPU_UNSUPPORTED_UPSCALER_ENGINES.has(upscaleModel);
  const vulkanReady = Boolean(bootstrap?.vulkan_support) || forceUpscale || inlineCpuMode;
  const isCustomW = resizePreset === "Custom Bounds" || resizePreset === "Match Width (Auto H)";
  const isCustomH = resizePreset === "Custom Bounds" || resizePreset === "Match Height (Auto W)";

  const inlineModelGroups = getGroupedModelOptions(upscaleModel, bootstrap?.model_catalog || []);
  const inlineEngineItems = buildComputeEngineItems(inlineCpuMode);
  const inlineDeviceItems = buildComputeDeviceItems(bootstrap, true);
  const inlineScaleChoices = upscaleStyle.includes("x4") && !upscaleStyle.includes("animevideov3")
    ? ["4x"]
    : upscaleModel === "realcugan" && upscaleStyle === "models-nose"
    ? ["2x"]
    : upscaleModel === "waifu2x"
    ? ["1x", "2x", "4x", "8x"]
    : ["2x", "3x", "4x"];

  useEffect(() => {
    if (!inlineScaleChoices.includes(upscaleScale)) {
      setUpscaleScale(inlineScaleChoices[0]);
    }
  }, [inlineScaleChoices, upscaleScale]);

  const handleUpscaleModelSwitch = (m) => {
    setUpscaleModel(m);
    if (m === "waifu2x") {
      setUpscaleStyle("models-cunet");
      setUpscaleScale("2x");
      setUpscaleNoise(0);
    } else if (m === "realcugan") {
      setUpscaleStyle("models-se");
      setUpscaleScale("2x");
      setUpscaleNoise(0);
    } else if (m === "srmd") {
      setUpscaleStyle("models-srmd");
      setUpscaleScale("2x");
      setUpscaleNoise(3);
    } else {
      setUpscaleStyle("realesr-animevideov3");
      setUpscaleScale("2x");
      setUpscaleNoise(-1);
    }
  };

  const handleLaunch = () => {
    onStart({
      output_format: outputFormat.toLowerCase(),
      settings: {
        jpeg_quality: saved.jpeg_quality || "High",
        jpeg_quality_num: jpegQuality,
        webp_quality: saved.webp_quality || "High",
        webp_quality_num: webpQuality,
        webp_lossless: webpLossless,
        png_compression: saved.png_compression || "Normal",
        png_compression_num: pngCompression,
        pdf_dpi: saved.pdf_dpi || "150 DPI",
        pdf_quality: saved.pdf_quality || "High",
        pdf_extract_all: pdfExtractAll,
        pdf_page_range: pdfPageRange.trim(),
        extract_layers: psdExtractLayers,
        psd_include_composite: psdIncludeComposite,
        psd_raw_layer_names: psdRawNames,
        resize_preset: resizePreset,
        custom_max_width: parseInt(customMaxW || "0", 10) || 0,
        custom_max_height: parseInt(customMaxH || "0", 10) || 0,
        resample_filter: resampleFilter,
        alpha_bg_color: alphaChoice === "Custom" ? alphaHex : alphaChoice,
        filename_prefix: prefix.trim(),
        filename_suffix: suffix.trim(),
        conflict_policy: conflictPolicy,
        preserve_exif: preserveExif,
        mirror_folders: mirrorFolders,
      },
      enable_upscale: enableUpscale && ["PNG", "JPEG", "WEBP"].includes(outputFormat),
      upscale_settings: {
        model: upscaleModel,
        style_model: upscaleStyle,
        scale: upscaleScale,
        noise_level: upscaleNoise,
        tile_size: upscaleTile.includes("Auto") ? 0 : parseInt(upscaleTile, 10) || 0,
        gpu_id: upscaleGpu,
        tta_mode: upscaleTta,
      },
    });
  };

  const resetPresetToDefault = () => {
    setActivePreset("");
    setOutputFormat("PNG");
    setJpegQuality(qMap[saved.jpeg_quality] || 85);
    setWebpQuality(qMap[saved.webp_quality] || 85);
    setWebpLossless(false);
    setPngCompression(cMap[saved.png_compression] ?? 6);
    setResizePreset("Original (100%)");
    setPsdExtractLayers(false);
    setPsdIncludeComposite(true);
    setPsdRawNames(false);
    setPdfExtractAll(false);
    setPdfPageRange("");
    setPreserveExif(saved.preserve_exif !== false);
  };

  const inlineVariantGroups = inlineModelGroups.map((g) => ({ label: g.group, options: g.items }));

  return (
    <GlassPanel className="p-3 sm:p-4 flex flex-col gap-2.5 sm:gap-3 w-full lg:w-[378px] xl:w-[420px] 2xl:w-[456px] shrink-0 lg:h-full">
      <div className="lg:flex-1 lg:overflow-y-auto lg:pr-1 space-y-2.5 sm:space-y-3">
        {/* Workflow Presets */}
        <GlassCard
          title="Workflow Presets"
          badge={activePreset ? `${activePreset} active` : null}
        >
          <div className="grid grid-cols-2 gap-2">
            {[
              {
                label: "Web WEBP",
                Icon: Globe,
                apply: () => {
                  setOutputFormat("WEBP");
                  setWebpLossless(false);
                  setWebpQuality(85);
                  setResizePreset("Original (100%)");
                  setPsdExtractLayers(false);
                  setPdfExtractAll(false);
                  setPreserveExif(false);
                },
              },
              {
                label: "Archival PNG",
                Icon: Archive,
                apply: () => {
                  setOutputFormat("PNG");
                  setPngCompression(6);
                  setResizePreset("Original (100%)");
                  setPsdExtractLayers(false);
                  setPdfExtractAll(false);
                  setPreserveExif(true);
                },
              },
              {
                label: "PSD Layers",
                Icon: Layers,
                apply: () => {
                  setOutputFormat("PNG");
                  setPsdExtractLayers(true);
                  setPsdIncludeComposite(true);
                  setPsdRawNames(false);
                  setPdfExtractAll(false);
                  setResizePreset("Original (100%)");
                },
              },
              {
                label: "PDF Pages",
                Icon: FileText,
                apply: () => {
                  setOutputFormat("PNG");
                  setPdfExtractAll(true);
                  setPdfPageRange("");
                  setPsdExtractLayers(false);
                  setResizePreset("Original (100%)");
                },
              },
            ].map(({ label, Icon, apply }) => {
              const isSelected = activePreset === label;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={isSelected}
                  title={isSelected ? "Click again to undo preset and restore defaults" : `Apply ${label} preset`}
                  onClick={() => {
                    if (isSelected) {
                      resetPresetToDefault();
                    } else {
                      setActivePreset(label);
                      apply();
                    }
                  }}
                  className={`rounded-xl px-3 py-2 text-[12px] font-semibold flex items-center gap-2 transition-all cursor-pointer border ${
                    isSelected
                      ? "bg-[var(--accent)]/25 border-[var(--accent)] text-white shadow-[0_0_14px_var(--accent-soft)]"
                      : "bg-white/[0.05] hover:bg-white/[0.09] border-white/[0.09] text-white/85 hover:text-white"
                  }`}
                >
                  {isSelected ? (
                    <Check className="w-3.5 h-3.5 text-[var(--accent-hover)] shrink-0" />
                  ) : (
                    <Icon className="w-3.5 h-3.5 text-white/65 shrink-0" />
                  )}
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </GlassCard>

        {/* Output Format & Contextual Sliders */}
        <GlassCard title="Output Format & Encoding">
          <SettingRow label="Output Format">
            <GlassSelect
              label="Output Format"
              value={outputFormat}
              onValueChange={(v) => {
                setActivePreset("");
                setOutputFormat(v);
              }}
              items={(bootstrap?.formats?.output || ["PNG", "JPEG", "BMP", "GIF", "TIFF", "WEBP", "PDF"]).map((f) => ({
                value: f,
                label: f,
              }))}
            />
          </SettingRow>

          {outputFormat === "JPEG" && (
            <SettingRow label="JPEG Quality">
              <div className="flex items-center gap-3.5 pr-0.5">
                <GlassSlider
                  label="JPEG quality"
                  min={10}
                  max={100}
                  value={jpegQuality}
                  onChange={setJpegQuality}
                />
                <span className="text-[12px] font-bold w-11 text-right tabular-nums shrink-0">{jpegQuality}%</span>
              </div>
            </SettingRow>
          )}

          {outputFormat === "WEBP" && (
            <>
              <SettingRow label="WEBP Quality">
                <div className="flex items-center gap-3.5 pr-0.5">
                  <GlassSlider
                    label="WEBP quality"
                    min={10}
                    max={100}
                    disabled={webpLossless}
                    value={webpQuality}
                    onChange={setWebpQuality}
                  />
                  <span className="text-[12px] font-bold w-11 text-right tabular-nums shrink-0">{webpQuality}%</span>
                </div>
              </SettingRow>
              <GlassSwitch
                checked={webpLossless}
                onChange={setWebpLossless}
                label="Lossless WEBP Encoding"
                sublabel="Bit-exact transparency & lines"
              />
            </>
          )}

          {outputFormat === "PNG" && (
            <SettingRow label="Compression">
              <div className="flex items-center gap-3.5 pr-0.5">
                <GlassSlider
                  label="PNG compression level"
                  min={0}
                  max={9}
                  value={pngCompression}
                  onChange={setPngCompression}
                />
                <span className="text-[12px] font-bold w-11 text-right tabular-nums shrink-0">Lvl {pngCompression}</span>
              </div>
            </SettingRow>
          )}

          {["JPEG", "BMP", "PDF"].includes(outputFormat) && (
            <SettingRow label="Alpha Matte">
              <div className="flex items-center gap-2">
                <GlassSelect
                  label="Alpha Matte"
                  value={alphaChoice}
                  onValueChange={setAlphaChoice}
                  items={[
                    { value: "White", label: "White (#FFFFFF)" },
                    { value: "Black", label: "Black (#000000)" },
                    { value: "Gray", label: "Neutral Gray" },
                    { value: "Custom", label: "Custom Color" },
                  ]}
                  className="flex-1"
                />
                {alphaChoice === "Custom" && (
                  <input
                    type="color"
                    aria-label="Custom matte hex color"
                    value={alphaHex}
                    onChange={(e) => setAlphaHex(e.target.value)}
                    className="w-8 h-8 swatch-picker shrink-0"
                  />
                )}
              </div>
            </SettingRow>
          )}
        </GlassCard>

        {/* Dimensions & Resampling */}
        <GlassCard title="Dimensions & Resampling">
          <SettingRow label="Resize Mode">
            <GlassSelect
              label="Resize Mode"
              value={resizePreset}
              onValueChange={setResizePreset}
              items={[
                ...(bootstrap?.formats?.resize_presets || ["Original (100%)", "25%", "50%", "75%", "150%", "200%", "Custom Bounds"]),
                "Match Width (Auto H)",
                "Match Height (Auto W)",
              ].map((p) => ({ value: p, label: p }))}
            />
          </SettingRow>

          <AnimatePresence initial={false}>
            {(isCustomW || isCustomH) && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden flex items-center gap-2"
              >
                {isCustomW && (
                  <GlassInput
                    label="Max width in pixels"
                    type="number"
                    min={1}
                    placeholder="Max W px"
                    value={customMaxW}
                    onValueChange={setCustomMaxW}
                    className="flex-1"
                  />
                )}
                {isCustomH && (
                  <GlassInput
                    label="Max height in pixels"
                    type="number"
                    min={1}
                    placeholder="Max H px"
                    value={customMaxH}
                    onValueChange={setCustomMaxH}
                    className="flex-1"
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <SettingRow label="Resampling">
            <GlassSelect
              label="Resampling filter"
              value={resampleFilter}
              onValueChange={setResampleFilter}
              items={[
                { value: "lanczos", label: "Lanczos (Sharp)" },
                { value: "bicubic", label: "Bicubic (Balanced)" },
                { value: "bilinear", label: "Bilinear (Fast)" },
                { value: "nearest", label: "Nearest (Pixel Art)" },
              ]}
            />
          </SettingRow>
        </GlassCard>

        {/* PSD & PDF Extraction */}
        <GlassCard title="PSD & PDF Extraction">
          <GlassSwitch
            checked={pdfExtractAll}
            onChange={setPdfExtractAll}
            label="Extract Multi-Page PDFs"
            sublabel="Rasterizes selected pages into document folder"
          />

          <AnimatePresence initial={false}>
            {pdfExtractAll && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden pl-2 border-l-2 border-[var(--accent)]/40"
              >
                <SettingRow label="Page Range">
                  <GlassInput
                    label="PDF page range"
                    placeholder="All (or e.g. 1-4, 7)"
                    value={pdfPageRange}
                    onValueChange={setPdfPageRange}
                  />
                </SettingRow>
              </motion.div>
            )}
          </AnimatePresence>

          <GlassSwitch
            checked={psdExtractLayers}
            onChange={setPsdExtractLayers}
            label="Extract Visible PSD Layers"
            sublabel="Saves each layer cleanly per PSD folder"
          />

          <AnimatePresence initial={false}>
            {psdExtractLayers && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden pl-2 border-l-2 border-[var(--accent)]/40 space-y-2"
              >
                <GlassSwitch
                  checked={psdIncludeComposite}
                  onChange={setPsdIncludeComposite}
                  label="Include Flattened Composite"
                />
                <GlassSwitch
                  checked={psdRawNames}
                  onChange={setPsdRawNames}
                  label="Keep Raw Photoshop Filenames"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </GlassCard>

        {/* Inline AI Super-Resolution */}
        <GlassCard
          title="Inline AI Super-Resolution"
          rightHeader={
            <label className="flex items-center gap-1.5 text-[11px] text-amber-300 cursor-pointer">
              <Checkbox
                checked={forceUpscale}
                onCheckedChange={setForceUpscale}
              />
              Force
            </label>
          }
        >
          <GlassSwitch
            checked={enableUpscale && vulkanReady}
            disabled={!vulkanReady}
            onChange={setEnableUpscale}
            label="Run AI Upscaler After Convert"
            sublabel={
              inlineCpuMode
                ? `CPU Compute (${bootstrap?.cpu_info?.short_name || "CPU"}) — ESRGAN & Real-CUGAN`
                : vulkanReady
                ? "Vulkan Neural Pipeline Ready"
                : "Requires Vulkan GPU or Force"
            }
          />

          <AnimatePresence initial={false}>
            {enableUpscale && vulkanReady && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden pt-2 border-t border-white/10 space-y-2"
              >
                <SettingRow label="Engine">
                  <GlassSelect
                    label="Inline upscale engine"
                    value={upscaleModel}
                    onValueChange={handleUpscaleModelSwitch}
                    items={inlineEngineItems}
                  />
                </SettingRow>
                {inlineCpuUnsupported && (
                  <div className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-2.5 py-1.5 text-[11px] text-rose-200">
                    CPU compute not supported for {upscaleModel.toUpperCase()}. Pick Upscayl / Real-ESRGAN, Real-CUGAN, or switch to GPU.
                  </div>
                )}
                <SettingRow label="Variant">
                  <GlassSelect
                    label="Inline model variant"
                    value={upscaleStyle}
                    onValueChange={setUpscaleStyle}
                    groups={inlineVariantGroups}
                  />
                </SettingRow>
                <SettingRow label="Scale / Device">
                  <div className="flex gap-2">
                    <GlassSelect
                      label="Inline upscale factor"
                      value={upscaleScale}
                      onValueChange={setUpscaleScale}
                      items={inlineScaleChoices.map((s) => ({ value: s, label: s }))}
                      className="w-20 shrink-0"
                    />
                    <GlassSelect
                      label="Compute GPU"
                      value={upscaleGpu}
                      onValueChange={setUpscaleGpu}
                      items={inlineDeviceItems}
                      className="flex-1"
                    />
                  </div>
                </SettingRow>
                <SettingRow label="Tile Size">
                  <GlassSelect
                    label="VRAM Tile Size"
                    value={upscaleTile}
                    onValueChange={setUpscaleTile}
                    items={(bootstrap?.formats?.tile_sizes || ["Auto (0)", "64", "100", "200", "400"]).map((t) => ({
                      value: t,
                      label: t,
                    }))}
                  />
                </SettingRow>
                <GlassSwitch checked={upscaleTta} onChange={setUpscaleTta} label="8-Pass TTA Mode" />
              </motion.div>
            )}
          </AnimatePresence>
        </GlassCard>

        {/* Advanced Pipeline Accordion */}
        <CollapsibleGlassCard title="Advanced Naming & Pipeline" defaultOpen={false}>
          <SettingRow label="Name Affixes">
            <div className="flex gap-2">
              <GlassInput
                label="Filename prefix"
                placeholder="Prefix"
                value={prefix}
                onValueChange={setPrefix}
                className="flex-1"
              />
              <GlassInput
                label="Filename suffix"
                placeholder="Suffix"
                value={suffix}
                onValueChange={setSuffix}
                className="flex-1"
              />
            </div>
          </SettingRow>

          <SettingRow label="If File Exists">
            <GlassSelect
              label="Conflict policy"
              value={conflictPolicy}
              onValueChange={setConflictPolicy}
              items={[
                { value: "overwrite", label: "Overwrite existing" },
                { value: "skip", label: "Skip existing" },
                { value: "rename", label: "Auto-rename (_1, _2)" },
              ]}
            />
          </SettingRow>

          <GlassSwitch
            checked={preserveExif}
            onChange={setPreserveExif}
            label="Preserve EXIF & ICC Color Profile"
          />
          <GlassSwitch
            checked={mirrorFolders}
            onChange={setMirrorFolders}
            label="Mirror Source Subfolder Hierarchy"
          />
        </CollapsibleGlassCard>
      </div>

      {/* Hero Button */}
      <Button
        variant="filled"
        size="lg"
        loading={isBusy}
        icon={<Sparkles />}
        disabled={isBusy || selectedCount === 0 || !outputDir || inlineCpuUnsupported}
        onClick={handleLaunch}
        className="w-full shrink-0"
      >
        {isBusy
          ? "Processing Batch..."
          : inlineCpuUnsupported
          ? "CPU compute not supported"
          : `Convert ${selectedCount || ""} File${selectedCount === 1 ? "" : "s"}`}
      </Button>
    </GlassPanel>
  );
}

export default React.memo(ConverterWorkspace);

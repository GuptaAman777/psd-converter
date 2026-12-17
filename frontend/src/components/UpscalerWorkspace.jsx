import React, { useEffect, useMemo, useRef, useState } from "react";
import { Wand2, Download } from "lucide-react";
import {
  GlassPanel,
  GlassCard,
  CollapsibleGlassCard,
  SettingRow,
  GlassSwitch,
  GlassSelect,
  GlassInput,
  Button,
  SegmentedControl,
} from "./GlassPrimitives";
import {
  buildComputeDeviceItems,
  buildComputeEngineItems,
  CPU_UNSUPPORTED_UPSCALER_ENGINES,
  getGroupedModelOptions,
} from "../utils/aiModels";

const MODEL_META = {
  realesr: {
    styles: [
      { label: "AnimeVideo V3 (2x/3x/4x)", value: "realesr-animevideov3" },
      { label: "RealESRGAN+ (4x Photo)", value: "realesrgan-x4plus" },
      { label: "RealESRGAN+ Anime (4x)", value: "realesrgan-x4plus-anime" },
      { label: "RealESRNet+ (4x Natural)", value: "realesrnet-x4plus" },
      { label: "Classic ESRGAN (4x)", value: "esrgan-x4" },
    ],
  },
  realcugan: {
    styles: [
      { label: "SE (Standard)", value: "models-se" },
      { label: "Pro (Advanced)", value: "models-pro" },
      { label: "Nose (Retain Details)", value: "models-nose" },
    ],
  },
  waifu2x: {
    styles: [
      { label: "CUnet (Best Quality)", value: "models-cunet" },
      { label: "Upconv (Anime/Art)", value: "models-upconv_7_anime_style_art_rgb" },
      { label: "Upconv (Photo)", value: "models-upconv_7_photo" },
    ],
  },
  srmd: {
    styles: [{ label: "SRMD (Photo Super-Resolution)", value: "models-srmd" }],
  },
};

function UpscalerWorkspace({
  bootstrap,
  selectedCount,
  outputDir,
  isBusy,
  onStart,
  onPreviewRuleChange,
  onOpenModelManager,
  externalModelSelection,
}) {
  const [model, setModel] = useState("realesr");
  const [styleModel, setStyleModel] = useState("realesr-animevideov3");
  const [scale, setScale] = useState("2x");
  const [noiseLevel, setNoiseLevel] = useState(0);
  const [syncgapMode, setSyncgapMode] = useState(3);
  const [postResizeMode, setPostResizeMode] = useState("Native");
  const [outputFormat, setOutputFormat] = useState("Keep Original");
  const [customSuffix, setCustomSuffix] = useState("");
  const [conflictPolicy, setConflictPolicy] = useState("overwrite");
  const [tileSize, setTileSize] = useState("Auto (0)");
  const globalComputeMode = bootstrap
    ? bootstrap.settings?.compute_device === "cpu" || !bootstrap.vulkan_support
      ? "cpu"
      : "gpu"
    : "gpu";
  const [gpuId, setGpuId] = useState(globalComputeMode === "cpu" ? "-1" : "auto");
  const lastGlobalCompute = useRef(bootstrap ? globalComputeMode : null);
  useEffect(() => {
    if (!bootstrap) return;
    if (globalComputeMode !== lastGlobalCompute.current) {
      lastGlobalCompute.current = globalComputeMode;
      setGpuId(globalComputeMode === "cpu" ? "-1" : "auto");
    }
  }, [bootstrap, globalComputeMode]);

  const [threadSpec, setThreadSpec] = useState("1:2:2");
  const [ttaMode, setTtaMode] = useState(false);

  const isCpuMode = gpuId === "-1" || (gpuId === "auto" && globalComputeMode === "cpu");
  const cpuUnsupported = isCpuMode && CPU_UNSUPPORTED_UPSCALER_ENGINES.has(model);
  const engineItems = useMemo(() => buildComputeEngineItems(isCpuMode), [isCpuMode]);
  const deviceItems = useMemo(() => buildComputeDeviceItems(bootstrap), [bootstrap]);

  const modelGroups = useMemo(
    () => getGroupedModelOptions(model, bootstrap?.model_catalog || []),
    [model, bootstrap?.model_catalog]
  );

  useEffect(() => {
    if (externalModelSelection?.style_model) {
      setModel(externalModelSelection.model || "realesr");
      setStyleModel(externalModelSelection.style_model);
      setScale("4x");
    }
  }, [externalModelSelection]);

  const scaleChoices = (() => {
    if (model === "realesr") {
      return ["2x", "3x", "4x", "8x"];
    }
    if (model === "realcugan") {
      return styleModel === "models-nose" ? ["2x"] : ["2x", "3x", "4x", "8x"];
    }
    if (model === "waifu2x") {
      return styleModel.includes("upconv") ? ["2x", "4x"] : ["1x", "2x", "4x", "8x"];
    }
    return ["2x", "3x", "4x", "8x"];
  })();

  useEffect(() => {
    if (!scaleChoices.includes(scale)) {
      setScale(scaleChoices[0]);
    }
  }, [scaleChoices, scale]);

  useEffect(() => {
    const suf = customSuffix.trim() || `_${scale}`;
    const ext = outputFormat === "Keep Original" ? "" : outputFormat.toLowerCase();
    onPreviewRuleChange({ suffix: suf, ext });
  }, [customSuffix, scale, outputFormat, onPreviewRuleChange]);

  const handleModelChange = (nextModel) => {
    setModel(nextModel);
    const firstStyle = MODEL_META[nextModel].styles[0].value;
    setStyleModel(firstStyle);
    setNoiseLevel(nextModel === "srmd" ? 3 : nextModel === "realesr" ? -1 : 0);
  };

  const noiseOptions = (() => {
    if (model === "realesr") return null;
    if (model === "srmd") {
      return [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => ({
        val: v,
        lbl: v === -1 ? "-1 (None)" : v === 3 ? "3 (Default)" : v === 10 ? "10 (Max)" : String(v),
      }));
    }
    if (model === "realcugan") {
      if (styleModel === "models-nose") return [{ val: 0, lbl: "0 (Low)" }];
      if (styleModel === "models-pro" || (styleModel === "models-se" && scale !== "2x")) {
        return [
          { val: -1, lbl: "-1 (None)" },
          { val: 0, lbl: "0 (Low)" },
          { val: 3, lbl: "3 (High)" },
        ];
      }
    }
    return [
      { val: -1, lbl: "-1 (None)" },
      { val: 0, lbl: "0 (Low)" },
      { val: 1, lbl: "1 (Light)" },
      { val: 2, lbl: "2 (Medium)" },
      { val: 3, lbl: "3 (High)" },
    ];
  })();

  const handleLaunch = () => {
    const keepOriginal = outputFormat === "Keep Original";
    onStart({
      model,
      style_model: styleModel,
      scale,
      noise_level: noiseOptions ? noiseLevel : -1,
      syncgap_mode: syncgapMode,
      post_resize_mode: postResizeMode,
      keep_format: keepOriginal,
      output_format: keepOriginal ? "PNG" : outputFormat,
      custom_suffix: customSuffix.trim(),
      conflict_policy: conflictPolicy,
      tile_size: tileSize,
      gpu_id: gpuId,
      thread_spec: threadSpec,
      tta_mode: ttaMode,
    });
  };

  const variantGroups = useMemo(
    () => modelGroups.map((g) => ({ label: g.group, options: g.items })),
    [modelGroups]
  );

  return (
    <GlassPanel className="p-3 sm:p-4 flex flex-col gap-2.5 sm:gap-3 w-full lg:w-[378px] xl:w-[420px] 2xl:w-[456px] shrink-0 lg:h-full">
      <div className="lg:flex-1 lg:overflow-y-auto lg:pr-1 space-y-2.5 sm:space-y-3">
        <GlassCard
          title="Model & Scale"
          rightHeader={
            onOpenModelManager && (
              <Button
                size="sm"
                tint="var(--accent-hover)"
                icon={<Download />}
                onClick={onOpenModelManager}
                title="Download additional NCNN AI models"
                className="whitespace-nowrap shrink-0"
              >
                More Models
              </Button>
            )
          }
        >
          <SettingRow label="AI Engine">
            <GlassSelect
              label="AI Engine"
              value={model}
              onValueChange={handleModelChange}
              items={engineItems}
            />
          </SettingRow>
          {cpuUnsupported && (
            <div
              data-testid="upscaler-cpu-unsupported"
              className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-2.5 py-1.5 text-[11px] text-rose-200"
            >
              CPU compute not supported for {model.toUpperCase()}. Pick Upscayl / Real-ESRGAN, Real-CUGAN, or switch back to Vulkan GPU.
            </div>
          )}

          <SettingRow label="Model Variant">
            <GlassSelect
              label="Model Variant"
              value={styleModel}
              onValueChange={setStyleModel}
              groups={variantGroups}
            />
          </SettingRow>

          {noiseOptions && (
            <SettingRow label="Denoise Level">
              <GlassSelect
                label="Denoise Level"
                value={String(noiseLevel)}
                onValueChange={(v) => setNoiseLevel(Number(v))}
                items={noiseOptions.map((o) => ({ value: String(o.val), label: o.lbl }))}
              />
            </SettingRow>
          )}

          {model === "realcugan" && (
            <SettingRow label="SyncGap (-c)" hint="Tile seam sync">
              <GlassSelect
                label="SyncGap"
                value={String(syncgapMode)}
                onValueChange={(v) => setSyncgapMode(Number(v))}
                items={[
                  { value: "3", label: "3 — Balanced / Default" },
                  { value: "2", label: "2 — Ultra-Precise Sync" },
                  { value: "1", label: "1 — Light Sync" },
                  { value: "0", label: "0 — No SyncGap" },
                ]}
              />
            </SettingRow>
          )}

          <SettingRow label="Scale Factor">
            <div className="max-w-full overflow-x-auto no-scrollbar">
              <SegmentedControl
                aria-label="Upscale factor"
                size="sm"
                items={scaleChoices.map((s) => ({ value: s, label: s }))}
                value={scale}
                onValueChange={setScale}
                style={{
                  "--lg-tab-width": `${Math.min(64, Math.floor(184 / Math.max(1, scaleChoices.length)))}px`,
                  "--lg-thumb-inset": "2px",
                  "--lg-lens-grow-x": "4px",
                  "--lg-lens-grow-y": "4px",
                }}
              />
            </div>
          </SettingRow>

          <SettingRow label="SSAA / Target" hint="Post Lanczos fit">
            <GlassSelect
              label="SSAA / Target"
              value={postResizeMode}
              onValueChange={setPostResizeMode}
              items={[
                { value: "Native", label: "Native Full Scale" },
                { value: "50% SSAA", label: "50% SSAA (Crisp Anti-Aliased)" },
                { value: "1920px Max Width", label: "1920px Max Width (1080p Fit)" },
                { value: "2560px Max Width", label: "2560px Max Width (1440p Fit)" },
                { value: "3840px Max Width", label: "3840px Max Width (4K Fit)" },
              ]}
            />
          </SettingRow>
        </GlassCard>

        <GlassCard title="Output Encoding">
          <SettingRow label="Output Format">
            <GlassSelect
              label="Output Format"
              value={outputFormat}
              onValueChange={setOutputFormat}
              items={[
                { value: "Keep Original", label: "Keep Original Format" },
                { value: "PNG", label: "PNG" },
                { value: "JPG", label: "JPG" },
                { value: "WEBP", label: "WEBP" },
              ]}
            />
          </SettingRow>
        </GlassCard>

        <CollapsibleGlassCard title="Hardware, Threads & Naming" defaultOpen={false}>
          <SettingRow label="Custom Suffix">
            <GlassInput
              label="Custom Suffix"
              placeholder={`Default (_${scale})`}
              value={customSuffix}
              onValueChange={setCustomSuffix}
            />
          </SettingRow>

          <SettingRow label="If File Exists">
            <GlassSelect
              label="If File Exists"
              value={conflictPolicy}
              onValueChange={setConflictPolicy}
              items={[
                { value: "overwrite", label: "Overwrite existing" },
                { value: "skip", label: "Skip existing" },
                { value: "rename", label: "Auto-rename (_1, _2)" },
              ]}
            />
          </SettingRow>

          <SettingRow label="VRAM Tile Size">
            <GlassSelect
              label="VRAM Tile Size"
              value={tileSize}
              onValueChange={setTileSize}
              items={(bootstrap?.formats?.tile_sizes || ["Auto (0)", "64", "100", "200", "400"]).map((t) => ({
                value: t,
                label: t,
              }))}
            />
          </SettingRow>

          <SettingRow label="Compute GPU">
            <GlassSelect
              label="Compute GPU"
              value={gpuId}
              onValueChange={setGpuId}
              items={deviceItems}
            />
          </SettingRow>

          <SettingRow label="Thread Spec (-j)">
            <GlassSelect
              label="Thread Spec"
              value={threadSpec}
              onValueChange={setThreadSpec}
              items={[
                { value: "1:2:2", label: "1:2:2 (Balanced Default)" },
                { value: "2:4:4", label: "2:4:4 (Fast NVMe / VRAM)" },
                { value: "1:1:1", label: "1:1:1 (Low Memory)" },
              ]}
            />
          </SettingRow>

          <GlassSwitch
            checked={ttaMode}
            onChange={setTtaMode}
            label="Enable TTA 8-Pass Ensemble"
            sublabel="Peak sharpness & detail, 8x slower"
          />
        </CollapsibleGlassCard>
      </div>

      <Button
        variant="filled"
        size="lg"
        loading={isBusy}
        icon={<Wand2 />}
        disabled={isBusy || selectedCount === 0 || !outputDir || cpuUnsupported}
        onClick={handleLaunch}
        className="w-full shrink-0"
      >
        {isBusy
          ? "Upscaling..."
          : cpuUnsupported
          ? "CPU compute not supported"
          : `Upscale ${selectedCount || ""} Image${selectedCount === 1 ? "" : "s"} (${scale})`}
      </Button>
    </GlassPanel>
  );
}

export default React.memo(UpscalerWorkspace);

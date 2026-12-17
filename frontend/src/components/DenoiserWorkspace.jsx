import React, { useEffect, useMemo, useRef, useState } from "react";
import { Eraser } from "lucide-react";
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
} from "./GlassPrimitives";
import { buildComputeDeviceItems } from "../utils/aiModels";

const ENGINES = [
  { id: "waifu2x_cunet", label: "Waifu2x (CUnet Anime)", engine: "waifu2x", model: "anime", cpuSupported: false },
  { id: "waifu2x_photo", label: "Waifu2x (Upconv Photo)", engine: "waifu2x", model: "photo", cpuSupported: false },
  { id: "realcugan", label: "Real-CUGAN (Fast SE)", engine: "realcugan", model: "models-se", cpuSupported: true },
  { id: "srmd", label: "SRMD (Photo & Scans)", engine: "srmd", model: "srmd", cpuSupported: false },
];

function DenoiserWorkspace({
  bootstrap,
  selectedCount,
  outputDir,
  isBusy,
  onStart,
  onPreviewRuleChange,
}) {
  const [engineKey, setEngineKey] = useState("waifu2x_cunet");
  const [noiseLevel, setNoiseLevel] = useState(2);
  const [blendPct, setBlendPct] = useState(100);
  const [outputFormat, setOutputFormat] = useState("Keep Original");
  const [customSuffix, setCustomSuffix] = useState("_denoised");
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

  const engineMeta = ENGINES.find((e) => e.id === engineKey) || ENGINES[0];
  const isCpuMode = gpuId === "-1" || (gpuId === "auto" && globalComputeMode === "cpu");
  const cpuUnsupported = isCpuMode && !engineMeta.cpuSupported;
  const denoiserItems = useMemo(
    () =>
      ENGINES.map((e) => {
        const disabled = isCpuMode && !e.cpuSupported;
        return {
          value: e.id,
          label: disabled ? `${e.label} — CPU compute not supported` : e.label,
          disabled,
        };
      }),
    [isCpuMode]
  );
  const deviceItems = useMemo(() => buildComputeDeviceItems(bootstrap), [bootstrap]);

  const handleEngineChange = (id) => {
    setEngineKey(id);
    if (id === "srmd") setNoiseLevel(3);
    else if (id === "realcugan") setNoiseLevel(1);
    else setNoiseLevel(2);
  };

  useEffect(() => {
    const suf = customSuffix.trim() || "_denoised";
    const ext = outputFormat === "Keep Original" ? "" : outputFormat.toLowerCase();
    onPreviewRuleChange({ suffix: suf, ext });
  }, [customSuffix, outputFormat, onPreviewRuleChange]);

  const noiseChoices = (() => {
    if (engineKey === "srmd") {
      return [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => ({
        val: v,
        lbl: v === -1 ? "-1 (None)" : v === 3 ? "3 (Default)" : v === 10 ? "10 (Max)" : `Level ${v}`,
      }));
    }
    if (engineKey === "realcugan") {
      return [
        { val: 1, lbl: "Level 1 (Light)" },
        { val: 2, lbl: "Level 2 (Medium)" },
        { val: 3, lbl: "Level 3 (High)" },
      ];
    }
    return [
      { val: 0, lbl: "Level 0 (Light)" },
      { val: 1, lbl: "Level 1 (Low)" },
      { val: 2, lbl: "Level 2 (Medium)" },
      { val: 3, lbl: "Level 3 (Strong)" },
    ];
  })();

  const handleLaunch = () => {
    const keepOriginal = outputFormat === "Keep Original";
    onStart({
      engine: engineMeta.engine,
      model: engineMeta.model,
      noise_level: noiseLevel,
      blend_pct: blendPct,
      keep_format: keepOriginal,
      output_format: keepOriginal ? "PNG" : outputFormat,
      custom_suffix: customSuffix.trim() || "_denoised",
      conflict_policy: conflictPolicy,
      tile_size: tileSize,
      gpu_id: gpuId,
      thread_spec: threadSpec,
      tta_mode: ttaMode,
    });
  };

  return (
    <GlassPanel className="p-3 sm:p-4 flex flex-col gap-2.5 sm:gap-3 w-full lg:w-[378px] xl:w-[420px] 2xl:w-[456px] shrink-0 lg:h-full">
      <div className="lg:flex-1 lg:overflow-y-auto lg:pr-1 space-y-2.5 sm:space-y-3">
        <GlassCard title="Noise Suppression Engine">
          <SettingRow label="Denoiser AI">
            <GlassSelect
              label="Denoiser AI"
              value={engineKey}
              onValueChange={handleEngineChange}
              items={denoiserItems}
            />
          </SettingRow>
          {cpuUnsupported && (
            <div
              data-testid="denoiser-cpu-unsupported"
              className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-2.5 py-1.5 text-[11px] text-rose-200"
            >
              CPU compute not supported for {engineMeta.label}. Pick Real-CUGAN or switch back to Vulkan GPU.
            </div>
          )}

          <SettingRow label="Strength">
            <GlassSelect
              label="Noise Strength"
              value={String(noiseLevel)}
              onValueChange={(v) => setNoiseLevel(Number(v))}
              items={noiseChoices.map((o) => ({ value: String(o.val), label: o.lbl }))}
            />
          </SettingRow>

          <SettingRow label="Grain Preserve" hint="Texture blend">
            <div className="flex items-center gap-3.5 pr-0.5">
              <GlassSlider
                label="Grain preserve percentage"
                min={10}
                max={100}
                value={blendPct}
                onChange={setBlendPct}
              />
              <span className="text-[12px] font-bold w-14 text-right tabular-nums shrink-0">
                {blendPct}% AI
              </span>
            </div>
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
          <SettingRow label="Suffix">
            <GlassInput
              label="Custom Suffix"
              placeholder="_denoised"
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

          <GlassSwitch checked={ttaMode} onChange={setTtaMode} label="Enable TTA 8-Pass Ensemble" />
        </CollapsibleGlassCard>
      </div>

      <Button
        variant="filled"
        size="lg"
        loading={isBusy}
        icon={<Eraser />}
        disabled={isBusy || selectedCount === 0 || !outputDir || cpuUnsupported}
        onClick={handleLaunch}
        className="w-full shrink-0"
      >
        {isBusy
          ? "Denoising..."
          : cpuUnsupported
          ? "CPU compute not supported"
          : `Denoise ${selectedCount || ""} Image${selectedCount === 1 ? "" : "s"}`}
      </Button>
    </GlassPanel>
  );
}

export default React.memo(DenoiserWorkspace);

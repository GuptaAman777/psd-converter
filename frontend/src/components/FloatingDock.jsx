import React from "react";
import {
  Sparkles, Wand2, Eraser, Layers, Settings, SplitSquareHorizontal,
  Cpu, Github, Zap
} from "lucide-react";
import { Glass, Button, SegmentedControl } from "./GlassPrimitives";

const TABS = [
  { id: "converter", label: "Converter", icon: Sparkles },
  { id: "upscaler", label: "Upscaler", icon: Wand2 },
  { id: "denoiser", label: "Denoiser", icon: Eraser },
  { id: "janai", label: "JaNai AI", icon: Zap },
  { id: "stitcher", label: "Stitcher", icon: Layers },
  { id: "settings", label: "Settings", icon: Settings },
];

function FloatingDock({
  activeTab,
  onSelectTab,
  version,
  gpuLabel,
  computeDevice = "gpu",
  cpuThreads = 0,
  cpuCores = 0,
  vulkanOk,
  onOpenCompare,
  hasComparePairs,
  onOpenGpuInfo,
  onOpenGithub,
}) {
  const segmentItems = TABS.map((tab) => {
    const Icon = tab.icon;
    return {
      value: tab.id,
      label: (
        <span className="inline-flex items-center gap-1.5">
          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">{tab.label}</span>
        </span>
      ),
    };
  });

  return (
    <header className="px-2 sm:px-3.5 pt-2 sm:pt-3 pb-1 shrink-0 z-20">
      <Glass
        variant="regular"
        className="px-2.5 sm:px-4 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 sm:gap-3"
        style={{ borderRadius: 22 }}
      >
        {/* Brand Cluster */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 order-1">
          <div
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 border border-white/25"
            style={{
              background: "linear-gradient(135deg, var(--hero-start, var(--accent-hover)), var(--hero-end, var(--accent)))",
            }}
          >
            <Sparkles className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <div className="leading-tight min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[13.5px] sm:text-[14px] font-bold tracking-tight text-white">
                ImageTool
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-hover)]">
                v{version}
              </span>
            </div>
            <div className="hidden sm:block text-[10px] text-white/55 font-medium tracking-wide">
              PSD &amp; AI Image Suite
            </div>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 order-2 lg:order-3">
          <Button
            size="md"
            variant="glass"
            tint={hasComparePairs ? "var(--accent-hover)" : undefined}
            icon={<SplitSquareHorizontal />}
            onClick={onOpenCompare}
            title="Before / After Split Inspector (Ctrl+B)"
          >
            <span className="hidden sm:inline">Compare</span>
          </Button>

          <Button
            size="md"
            variant="glass"
            onClick={onOpenGpuInfo}
            data-testid="dock-compute-btn"
            title={
              computeDevice === "cpu"
                ? `CPU Compute: ${gpuLabel} (${cpuThreads > 0 ? `${cpuThreads}/${cpuCores || "?"}` : "Auto"} Cores) — Click to switch GPU/CPU`
                : `Vulkan GPU: ${gpuLabel} — Click to switch GPU/CPU`
            }
          >
            <span className="inline-flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  computeDevice === "cpu"
                    ? "bg-sky-400 shadow-[0_0_8px_#38bdf8]"
                    : vulkanOk
                    ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                    : "bg-amber-400"
                }`}
              />
              <Cpu className={`w-4 h-4 ${computeDevice === "cpu" ? "shrink-0" : "md:hidden"}`} aria-hidden="true" />
              <span className="hidden md:inline max-w-[140px] truncate">{gpuLabel}</span>
            </span>
          </Button>

          <Button
            size="md"
            variant="glass"
            icon={<Github />}
            onClick={onOpenGithub}
            title="Open GuptaAman777/psd-converter on GitHub"
            aria-label="Open GitHub Repository"
          />
        </div>

        {/* Center Segmented Workspace Switcher (native Glisse lifting optical lens) */}
        <nav className="order-3 lg:order-2 w-full lg:w-auto flex items-center justify-center min-w-0">
          <div className="no-scrollbar max-w-full overflow-x-auto lg:overflow-visible py-1 px-1">
            <SegmentedControl
              aria-label="Workspace tabs"
              size="md"
              items={segmentItems}
              value={activeTab}
              onValueChange={onSelectTab}
              style={{
                "--lg-tab-width": "clamp(50px, 9.2vw, 118px)",
                "--lg-thumb-inset": "2px",
                "--lg-lens-grow-x": "16px",
                "--lg-lens-grow-y": "10px",
              }}
            />
          </div>
        </nav>
      </Glass>
    </header>
  );
}

export default React.memo(FloatingDock);

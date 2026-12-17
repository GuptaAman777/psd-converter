import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Layers, FolderPlus, FilePlus2, Trash2, X, FolderOpen, ArrowUpRight, UploadCloud } from "lucide-react";
import { apiPost, previewUrl } from "../api/client";
import {
  GlassPanel,
  Glass,
  GlassCard,
  SettingRow,
  GlassSwitch,
  GlassSlider,
  GlassSelect,
  GlassInput,
  Button,
  Checkbox,
} from "./GlassPrimitives";

function StitcherWorkspace({
  groups,
  selectedGroupIds,
  onToggleGroup,
  onAddFilesGroup,
  onAddFolderTree,
  onRemoveGroup,
  onClearGroups,
  onDropPaths,
  outputDir,
  onBrowseOutputDir,
  onOpenOutputDir,
  autoOpen,
  onSetAutoOpen,
  onPreviewFile,
  isBusy,
  onStart,
  dndResetTick = 0,
}) {
  const [layoutMode, setLayoutMode] = useState("Vertical (Top to Bottom)");
  const [gridColumns, setGridColumns] = useState(2);
  const [alignment, setAlignment] = useState("Center");
  const [resizeOption, setResizeOption] = useState("Don't Resize");
  const [sortMode, setSortMode] = useState("natural");
  const [reverseOrder, setReverseOrder] = useState(false);

  const [spacing, setSpacing] = useState(0);
  const [outerPadding, setOuterPadding] = useState(0);
  const [bgChoice, setBgChoice] = useState("Transparent");
  const [customHex, setCustomHex] = useState("#1E1E2E");

  const [outputFormat, setOutputFormat] = useState("PNG");
  const [quality, setQuality] = useState(95);

  const [estimates, setEstimates] = useState({});
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setIsDragging(false);
  }, [dndResetTick]);

  useEffect(() => {
    if (!groups.length) {
      setEstimates({});
      return;
    }
    let cancelled = false;
    apiPost("/api/stitch-estimate", {
      groups: groups.map((g) => ({ id: g.id, files: g.files || [] })),
      layout_mode: layoutMode,
      grid_columns: gridColumns,
      spacing,
      outer_padding: outerPadding,
      output_format: outputFormat,
      sort_mode: sortMode,
      reverse_order: reverseOrder,
    })
      .then((res) => {
        if (cancelled) return;
        const map = {};
        for (const item of res.estimates || []) {
          map[item.id] = item;
        }
        setEstimates(map);
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, [groups, layoutMode, gridColumns, spacing, outerPadding, outputFormat, sortMode, reverseOrder]);

  const activeGroups = groups.filter((g) => selectedGroupIds[g.id] !== false);

  const handleLaunch = () => {
    onStart({
      groups: activeGroups,
      layout_mode: layoutMode,
      grid_columns: gridColumns,
      alignment,
      resize_option: resizeOption,
      sort_mode: sortMode,
      reverse_order: reverseOrder,
      spacing,
      outer_padding: outerPadding,
      bg_color: bgChoice === "Custom" ? customHex : bgChoice,
      output_format: outputFormat,
      quality,
    });
  };

  return (
    <div className="flex flex-col lg:flex-row gap-2.5 sm:gap-3.5 lg:h-full lg:min-h-0">
      {/* Left Configuration Column */}
      <GlassPanel className="p-3 sm:p-4 flex flex-col gap-3 w-full lg:w-[378px] xl:w-[420px] 2xl:w-[456px] shrink-0 lg:h-full">
        <div className="lg:flex-1 lg:overflow-y-auto lg:pr-1 space-y-2.5 sm:space-y-3">
          <GlassCard title="Canvas Layout & Ordering">
            <SettingRow label="Stitch Direction">
              <GlassSelect
                label="Stitch Direction"
                value={layoutMode}
                onValueChange={setLayoutMode}
                items={[
                  { value: "Vertical (Top to Bottom)", label: "Vertical (Top to Bottom)" },
                  { value: "Vertical (Bottom to Top)", label: "Vertical (Bottom to Top)" },
                  { value: "Horizontal (Left to Right)", label: "Horizontal (Left to Right)" },
                  { value: "Horizontal (Right to Left)", label: "Horizontal (Right to Left)" },
                  { value: "Grid (Matrix Layout)", label: "Grid (Matrix Layout)" },
                ]}
              />
            </SettingRow>

            <AnimatePresence initial={false}>
              {layoutMode.includes("Grid") && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <SettingRow label="Grid Columns">
                    <GlassInput
                      label="Grid columns"
                      type="number"
                      min={2}
                      max={20}
                      value={String(gridColumns)}
                      onValueChange={(v) => setGridColumns(Math.max(2, Math.min(20, Number(v) || 2)))}
                    />
                  </SettingRow>
                </motion.div>
              )}
            </AnimatePresence>

            <SettingRow label="Alignment">
              <GlassSelect
                label="Alignment"
                value={alignment}
                onValueChange={setAlignment}
                items={[
                  { value: "Center", label: "Center" },
                  { value: "Start (Left/Top)", label: "Start (Left/Top)" },
                  { value: "End (Right/Bottom)", label: "End (Right/Bottom)" },
                ]}
              />
            </SettingRow>

            <SettingRow label="Resize Images">
              <GlassSelect
                label="Resize Images"
                value={resizeOption}
                onValueChange={setResizeOption}
                items={[
                  { value: "Don't Resize", label: "Don't Resize" },
                  { value: "Match Smallest", label: "Match Smallest" },
                  { value: "Match Largest", label: "Match Largest" },
                  { value: "Match First", label: "Match First" },
                ]}
              />
            </SettingRow>

            <SettingRow label="Stacking Order">
              <GlassSelect
                label="Stacking Order"
                value={sortMode}
                onValueChange={setSortMode}
                items={[
                  { value: "natural", label: "Natural Order (1, 2, 10)" },
                  { value: "alpha", label: "Alphabetical (A–Z)" },
                  { value: "mtime", label: "Modified Time" },
                ]}
              />
            </SettingRow>

            <GlassSwitch
              checked={reverseOrder}
              onChange={setReverseOrder}
              label="Reverse Sequence"
            />
          </GlassCard>

          <GlassCard title="Spacing, Margins & Matte">
            <SettingRow label="Panel Gap (px)" hint="Negative overlaps">
              <GlassInput
                label="Panel Gap px"
                type="number"
                min={-200}
                max={500}
                value={String(spacing)}
                onValueChange={(v) => setSpacing(Number(v) || 0)}
              />
            </SettingRow>

            <SettingRow label="Outer Margin (px)">
              <GlassInput
                label="Outer Margin px"
                type="number"
                min={0}
                max={200}
                value={String(outerPadding)}
                onValueChange={(v) => setOuterPadding(Math.max(0, Number(v) || 0))}
              />
            </SettingRow>

            <SettingRow label="Canvas Matte">
              <div className="flex items-center gap-2">
                <GlassSelect
                  label="Canvas Matte"
                  value={bgChoice}
                  onValueChange={setBgChoice}
                  items={[
                    { value: "Transparent", label: "Transparent" },
                    { value: "White", label: "White" },
                    { value: "Black", label: "Black" },
                    { value: "Custom", label: "Custom Color" },
                  ]}
                  className="flex-1"
                />
                {bgChoice === "Custom" && (
                  <input
                    type="color"
                    aria-label="Custom canvas matte color"
                    value={customHex}
                    onChange={(e) => setCustomHex(e.target.value)}
                    className="w-8 h-8 swatch-picker shrink-0"
                  />
                )}
              </div>
            </SettingRow>
          </GlassCard>

          <GlassCard title="Output Encoding">
            <SettingRow label="Format">
              <GlassSelect
                label="Output format"
                value={outputFormat}
                onValueChange={setOutputFormat}
                items={[
                  { value: "PNG", label: "PNG" },
                  { value: "JPEG", label: "JPEG" },
                  { value: "WEBP", label: "WEBP" },
                ]}
              />
            </SettingRow>

            {outputFormat !== "PNG" && (
              <SettingRow label="Encode Quality">
                <div className="flex items-center gap-3.5 pr-0.5">
                  <GlassSlider
                    label="Encode quality"
                    min={50}
                    max={100}
                    value={quality}
                    onChange={setQuality}
                  />
                  <span className="text-[12px] font-bold w-11 text-right shrink-0">{quality}%</span>
                </div>
              </SettingRow>
            )}
          </GlassCard>
        </div>

        <Button
          variant="filled"
          size="lg"
          loading={isBusy}
          icon={<Layers />}
          disabled={isBusy || activeGroups.length === 0 || !outputDir}
          onClick={handleLaunch}
          className="w-full shrink-0"
        >
          {isBusy ? "Stitching Canvases..." : `Stitch ${activeGroups.length || ""} Group${activeGroups.length === 1 ? "" : "s"}`}
        </Button>
      </GlassPanel>

      {/* Right Stitch Queue + Filmstrip Cards */}
      <GlassPanel
        className="p-2.5 sm:p-4 flex-1 flex flex-col gap-2.5 sm:gap-3 min-w-0 min-h-[380px] lg:min-h-0 lg:h-full relative"
        onDragEnter={(e) => {
          const types = e.dataTransfer?.types;
          if (types && !Array.from(types).includes("Files")) return;
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          if (!e.currentTarget.contains(e.relatedTarget)) setIsDragging(false);
        }}
        onDragOver={(e) => {
          const types = e.dataTransfer?.types;
          if (types && !Array.from(types).includes("Files")) return;
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const paths = Array.from(e.dataTransfer?.files || [])
            .map((f) => f.pywebviewFullPath || f.path || "")
            .filter(Boolean);
          if (paths.length) onDropPaths(paths);
        }}
      >
        <Glass
          variant="regular"
          className="px-2.5 sm:px-3 py-2 flex flex-wrap items-center justify-between gap-2"
          style={{ borderRadius: 18, "--lg-blur": "var(--it-glass-blur, 8px)" }}
        >
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Button variant="filled" size="md" icon={<FilePlus2 />} onClick={onAddFilesGroup}>
              Add Files Group
            </Button>
            <Button size="md" icon={<FolderPlus />} onClick={onAddFolderTree}>
              Folder Tree
            </Button>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 ml-auto">
            <span className="text-[11.5px] sm:text-[12px] text-white/60 font-medium">{groups.length} group(s)</span>
            <Button
              size="md"
              destructive={groups.length > 0}
              icon={<Trash2 />}
              disabled={groups.length === 0}
              onClick={onClearGroups}
            >
              Clear
            </Button>
          </div>
        </Glass>

        <div className="relative flex-1 min-h-[180px] rounded-2xl bg-white/[0.02] border border-white/[0.08] overflow-y-auto p-2.5 sm:p-3 space-y-2.5 flex flex-col">
          {groups.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-3 sm:px-6">
              <Glass
                variant="regular"
                className="max-w-md w-full p-5 sm:p-6 flex flex-col items-center gap-2.5"
                style={{ borderRadius: 24, "--lg-blur": "var(--it-glass-blur, 8px)" }}
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[var(--accent-soft)] border border-white/25 flex items-center justify-center">
                  <UploadCloud className="w-6 h-6 sm:w-7 sm:h-7 text-[var(--accent-hover)]" />
                </div>
                <div className="text-[14.5px] sm:text-[16px] font-bold text-white">Drop Chapter Folders or Image Sets</div>
                <div className="text-[11.5px] sm:text-[12px] text-white/60">
                  Builds continuous strips or grids with safe WebP/JPEG pixel limit chunking
                </div>
                <div className="flex flex-wrap justify-center items-center gap-2 pt-1">
                  <Button variant="filled" size="md" onClick={onAddFilesGroup}>
                    + Files Group
                  </Button>
                  <Button size="md" onClick={onAddFolderTree}>
                    Folder Tree
                  </Button>
                </div>
              </Glass>
            </div>
          ) : (
            groups.map((grp) => {
              const est = estimates[grp.id];
              const files = est?.sorted_files || grp.files || [];
              const checked = selectedGroupIds[grp.id] !== false;
              return (
                <div
                  key={grp.id}
                  className={`rounded-2xl bg-white/[0.045] hover:bg-white/[0.075] border border-white/[0.09] p-3.5 space-y-2.5 transition-colors ${!checked ? "opacity-60" : ""}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Checkbox
                        aria-label={`Include ${grp.name}`}
                        checked={checked}
                        onCheckedChange={(val) => onToggleGroup(grp.id, val)}
                      />
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-white truncate">
                          {grp.name} → {grp.name}_stitched.{outputFormat.toLowerCase()}
                        </div>
                        <div className="text-[11px] text-white/60 mt-0.5">
                          {est?.count ?? files.length} images • {est?.size_str || grp.size_str || "0 B"}
                          {est?.estimate ? ` • ${est.estimate}` : ""}
                        </div>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      destructive
                      icon={<X />}
                      aria-label={`Remove ${grp.name}`}
                      onClick={() => onRemoveGroup(grp.id)}
                    />
                  </div>

                  {files.length > 0 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                      {files.slice(0, 6).map((fp) => (
                        <button
                          key={fp}
                          type="button"
                          onClick={() => onPreviewFile(fp)}
                          title={`${fp.split(/[/\\]/).pop()} (click to preview)`}
                          className="w-12 h-12 rounded-xl bg-black/40 border border-white/10 hover:border-[var(--accent)] overflow-hidden shrink-0 flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <img
                            src={previewUrl(fp, 120)}
                            alt=""
                            loading="lazy"
                            draggable={false}
                            className="max-w-full max-h-full object-contain"
                          />
                        </button>
                      ))}
                      {files.length > 6 && (
                        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 text-white/75 shrink-0">
                          +{files.length - 6} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {isDragging && (
            <div className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl bg-[#070b16]/75 border-2 border-dashed border-[var(--accent)] pointer-events-none">
              <Glass variant="regular" className="px-8 py-6 text-center" style={{ borderRadius: 24 }}>
                <div className="text-[16px] font-bold text-white">Drop Folders or Image Group</div>
              </Glass>
            </div>
          )}
        </div>

        {/* Output Bar */}
        <Glass
          variant="regular"
          className="px-3 sm:px-3.5 py-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2"
          style={{ borderRadius: 16, "--lg-blur": "var(--it-glass-blur, 8px)" }}
        >
          <div className="flex items-center gap-2 min-w-[160px] flex-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-hover)] shrink-0">Output</span>
            <FolderOpen className="w-4 h-4 text-white/55 shrink-0" />
            <span className={`text-[12px] truncate ${outputDir ? "text-white font-medium" : "text-white/45"}`}>
              {outputDir || "Choose destination folder..."}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 ml-auto shrink-0">
            <div className="shrink-0 whitespace-nowrap">
              <GlassSwitch checked={autoOpen} onChange={onSetAutoOpen} label="Auto-open" />
            </div>
            <Button variant="filled" size="sm" onClick={onBrowseOutputDir}>
              Browse
            </Button>
            <Button
              size="sm"
              icon={<ArrowUpRight />}
              disabled={!outputDir}
              onClick={onOpenOutputDir}
            >
              Open
            </Button>
          </div>
        </Glass>
      </GlassPanel>
    </div>
  );
}

export default React.memo(StitcherWorkspace);

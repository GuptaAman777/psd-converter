import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FilePlus2, FolderPlus, LayoutList, LayoutGrid, FilterX,
  Trash2, Eye, X, FolderOpen, UploadCloud, Sparkles, ArrowUpRight
} from "lucide-react";
import { previewUrl } from "../api/client";
import { Glass, GlassSwitch, Button, SearchField, Select, SegmentedControl, Checkbox } from "./GlassPrimitives";

function naturalCompare(a, b) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

function formatPredictedName(item, previewRule) {
  if (!previewRule) return "";
  const suf = (previewRule.perFileSuffixes && previewRule.perFileSuffixes[item.path]) ?? previewRule.suffix ?? "";
  if (!suf && !previewRule.ext) return "";
  const dot = item.name.lastIndexOf(".");
  const stem = dot > 0 ? item.name.slice(0, dot) : item.name;
  const origExt = dot > 0 ? item.name.slice(dot + 1) : item.ext;
  const nextExt = previewRule.ext || origExt;
  return `${stem}${suf}.${nextExt}`;
}

function QueuePane({
  items,
  selectedMap,
  onToggleItem,
  onToggleAll,
  onAddFiles,
  onAddFolder,
  onDropPaths,
  onRemoveItem,
  onRemoveUnchecked,
  onClear,
  outputDir,
  onBrowseOutputDir,
  onOpenOutputDir,
  autoOpen,
  onSetAutoOpen,
  onPreviewFile,
  previewRule,
  dndResetTick = 0,
  emptyTitle = "Drop Images, PSDs, PDFs or Folders",
  emptySub = "Supports PNG, JPEG, WEBP, BMP, TIFF, GIF, multi-page PDF & layered PSD",
}) {
  const [filterText, setFilterText] = useState("");
  const [sortMode, setSortMode] = useState("natural");
  const [viewMode, setViewMode] = useState("list");
  const [inspectedPath, setInspectedPath] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);

  React.useEffect(() => {
    dragCounter.current = 0;
    setIsDragging(false);
  }, [dndResetTick]);

  const visibleItems = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const filtered = q
      ? items.filter((it) => it.name.toLowerCase().includes(q) || it.path.toLowerCase().includes(q))
      : [...items];

    if (sortMode === "alpha") {
      filtered.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    } else if (sortMode === "size") {
      filtered.sort((a, b) => (b.size_bytes || 0) - (a.size_bytes || 0));
    } else if (sortMode === "format") {
      filtered.sort((a, b) => a.ext.localeCompare(b.ext) || naturalCompare(a.name, b.name));
    } else {
      filtered.sort((a, b) => naturalCompare(a.path, b.path));
    }
    return filtered;
  }, [items, filterText, sortMode]);

  const checkedCount = useMemo(
    () => items.filter((it) => selectedMap[it.path] !== false).length,
    [items, selectedMap]
  );

  const checkedVisibleCount = useMemo(
    () => visibleItems.filter((it) => selectedMap[it.path] !== false).length,
    [visibleItems, selectedMap]
  );

  const allVisibleChecked = visibleItems.length > 0 && checkedVisibleCount === visibleItems.length;

  const activeItem = useMemo(() => {
    return items.find((it) => it.path === inspectedPath) || visibleItems[0] || null;
  }, [items, visibleItems, inspectedPath]);

  const hasDraggedFiles = (e) => {
    const types = e.dataTransfer?.types;
    return !types || Array.from(types).includes("Files");
  };

  const handleDragEnter = (e) => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    dragCounter.current += 1;
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    dragCounter.current = Math.max(0, dragCounter.current - 1);
    if (dragCounter.current === 0) setIsDragging(false);
  };

  const handleDragOver = (e) => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = "copy";
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    dragCounter.current = 0;
    setIsDragging(false);
    // Keep drop bubbling up to `document` so pywebview's DOMEventHandler resolves full OS file/folder paths.
    const fileList = Array.from(e.dataTransfer?.files || []);
    const paths = fileList
      .map((f) => f.pywebviewFullPath || f.path || "")
      .filter(Boolean);
    if (paths.length > 0) {
      onDropPaths(paths);
    }
  };

  return (
    <div
      className="rounded-2xl sm:rounded-3xl border border-white/[0.07] bg-white/[0.015] p-2.5 sm:p-4 flex flex-col gap-2.5 sm:gap-3 min-w-0 h-full relative"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Top Toolbar */}
      <Glass
        variant="regular"
        className="px-2.5 sm:px-3 py-2 flex flex-wrap items-center justify-between gap-2"
        style={{ borderRadius: 18, "--lg-blur": "var(--it-glass-blur, 8px)" }}
      >
        <div className="flex items-center gap-1.5 shrink-0">
          <Button variant="filled" size="md" icon={<FilePlus2 />} onClick={onAddFiles}>
            Add Files
          </Button>
          <Button size="md" icon={<FolderPlus />} onClick={onAddFolder}>
            Folder
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 flex-1 min-w-[200px] justify-end">
          <SearchField
            aria-label="Filter queue filename"
            size="md"
            value={filterText}
            onValueChange={setFilterText}
            placeholder="Filter filename..."
            className="flex-1 min-w-[130px] max-w-[260px]"
          />

          <Select
            aria-label="Sort queue"
            size="md"
            value={sortMode}
            onValueChange={setSortMode}
            items={[
              { value: "natural", label: "Natural" },
              { value: "alpha", label: "Name A–Z" },
              { value: "size", label: "File Size" },
              { value: "format", label: "Format" },
            ]}
          />

          <SegmentedControl
            aria-label="Queue layout view"
            size="md"
            value={viewMode}
            onValueChange={setViewMode}
            items={[
              { value: "list", label: <LayoutList className="w-4 h-4" aria-label="List view" /> },
              { value: "grid", label: <LayoutGrid className="w-4 h-4" aria-label="Grid view" /> },
            ]}
            style={{
              "--lg-tab-width": "40px",
              "--lg-thumb-inset": "2px",
              "--lg-lens-grow-x": "4px",
              "--lg-lens-grow-y": "4px",
            }}
          />

          <Button
            size="md"
            icon={<FilterX />}
            onClick={onRemoveUnchecked}
            title="Remove unchecked items"
            aria-label="Remove unchecked items"
          />

          <Button
            size="md"
            destructive={items.length > 0}
            icon={<Trash2 />}
            onClick={onClear}
            disabled={items.length === 0}
          >
            Clear
          </Button>
        </div>
      </Glass>

      {/* Subheader Select All Bar */}
      {items.length > 0 && (
        <div className="flex items-center justify-between gap-2 px-1.5 sm:px-2 py-0.5 text-[11px] text-white/65">
          <label className="flex items-center gap-2 hover:text-white cursor-pointer font-medium select-none">
            <Checkbox
              checked={allVisibleChecked}
              indeterminate={checkedVisibleCount > 0 && !allVisibleChecked}
              onCheckedChange={(val) => onToggleAll(Boolean(val), visibleItems.map((it) => it.path))}
              aria-label="Select all visible queue items"
            />
            <span>
              Select All ({checkedVisibleCount}/{visibleItems.length})
            </span>
          </label>
          <span className="truncate">{checkedCount} selected • {items.length} queued</span>
        </div>
      )}

      {/* Main Viewport */}
      <div className="relative flex-1 min-h-[180px] rounded-2xl bg-white/[0.02] border border-white/[0.08] overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-2 sm:p-2.5 flex flex-col">
          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-3 sm:p-6">
              <Glass
                variant="regular"
                className="max-w-md w-full p-5 sm:p-6 flex flex-col items-center gap-2.5"
                style={{ borderRadius: 24, "--lg-blur": "var(--it-glass-blur, 8px)" }}
              >
                <div
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center border border-white/25"
                  style={{
                    background: "linear-gradient(145deg, var(--accent-soft), rgba(255,255,255,0.06))",
                    boxShadow: "0 8px 28px var(--accent-soft)",
                  }}
                >
                  <UploadCloud className="w-6 h-6 sm:w-7 sm:h-7 text-[var(--accent-hover)]" />
                </div>
                <div className="text-[14.5px] sm:text-[16px] font-bold text-white">{emptyTitle}</div>
                <div className="text-[11.5px] sm:text-[12px] text-white/60 leading-relaxed">{emptySub}</div>
                <div className="flex flex-wrap justify-center items-center gap-2 pt-1.5">
                  <Button variant="filled" size="md" onClick={onAddFiles}>
                    + Choose Files
                  </Button>
                  <Button variant="glass" size="md" onClick={onAddFolder}>
                    Browse Folder
                  </Button>
                </div>
              </Glass>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-white/50">
              No queued items match &ldquo;{filterText}&rdquo;
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 min-[460px]:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 min-[2000px]:grid-cols-5 gap-2 sm:gap-2.5">
              {visibleItems.map((item) => {
                const isChecked = selectedMap[item.path] !== false;
                const isSelected = activeItem?.path === item.path;
                return (
                  <div
                    key={item.path}
                    onClick={() => setInspectedPath(item.path)}
                    onDoubleClick={() => onPreviewFile(item.path)}
                    className={`rounded-2xl p-2.5 cursor-pointer flex flex-col gap-2 border transition-colors ${isSelected
                        ? "bg-white/[0.1] border-[var(--accent)]/70 ring-1 ring-[var(--accent)]/60"
                        : "bg-white/[0.045] hover:bg-white/[0.08] border-white/[0.09]"
                      } ${!isChecked ? "opacity-55" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={(checked) => onToggleItem(item.path, checked)}
                          aria-label={`Select ${item.name}`}
                        />
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/10 text-white/80">
                          {item.ext}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="glass"
                        destructive
                        icon={<X />}
                        aria-label="Remove from queue"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveItem(item.path);
                        }}
                      />
                    </div>

                    <div className="h-24 rounded-xl bg-black/35 overflow-hidden flex items-center justify-center border border-white/5">
                      <img
                        src={previewUrl(item.path, 220)}
                        alt={item.name}
                        loading="lazy"
                        draggable={false}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>

                    <div className="min-w-0 text-center">
                      <div className="text-[11px] font-semibold text-white truncate">{item.name}</div>
                      <div className="text-[10px] text-white/50 truncate">
                        {[item.dims, item.size_str].filter(Boolean).join(" • ")}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1.5">
              {visibleItems.map((item) => {
                const isChecked = selectedMap[item.path] !== false;
                const isSelected = activeItem?.path === item.path;
                const pred = formatPredictedName(item, previewRule);
                return (
                  <div
                    key={item.path}
                    onClick={() => setInspectedPath(item.path)}
                    onDoubleClick={() => onPreviewFile(item.path)}
                    className={`rounded-2xl px-2.5 sm:px-3 py-2 cursor-pointer flex items-center gap-2 sm:gap-3 border transition-colors ${isSelected
                        ? "bg-white/[0.1] border-[var(--accent)]/70 ring-1 ring-[var(--accent)]/60"
                        : "bg-white/[0.045] hover:bg-white/[0.08] border-white/[0.09]"
                      } ${!isChecked ? "opacity-55" : ""}`}
                  >
                    <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={(checked) => onToggleItem(item.path, checked)}
                        aria-label={`Select ${item.name}`}
                      />
                    </div>

                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-black/35 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src={previewUrl(item.path, 120)}
                        alt={item.name}
                        loading="lazy"
                        draggable={false}
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[12px] sm:text-[12.5px] font-semibold text-white truncate">
                          {item.name}
                        </span>
                        {pred && (
                          <span className="hidden sm:inline-block text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-hover)] truncate max-w-[180px]">
                            → {pred}
                          </span>
                        )}
                      </div>
                      <div className="text-[10.5px] sm:text-[11px] text-white/55 truncate mt-0.5">
                        {[item.ext.toUpperCase(), item.dims, item.mode, item.size_str]
                          .filter(Boolean)
                          .join("  •  ")}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="glass"
                      icon={<Eye />}
                      title="Quick Full Preview"
                      aria-label="Quick Full Preview"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreviewFile(item.path);
                      }}
                      className="shrink-0"
                    />

                    <Button
                      size="sm"
                      variant="glass"
                      destructive
                      icon={<X />}
                      title="Remove from queue"
                      aria-label="Remove from queue"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveItem(item.path);
                      }}
                      className="shrink-0"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* GPU Liquid Glass Drag & Drop Refraction Portal */}
        <AnimatePresence>
          {isDragging && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl bg-[#070b16]/70 border-2 border-dashed border-[var(--accent)] pointer-events-none"
            >
              <Glass
                variant="regular"
                className="px-6 py-5 sm:px-9 sm:py-7 flex flex-col items-center gap-2.5 text-center mx-3"
                style={{ borderRadius: 24 }}
              >
                <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center border border-white/25">
                  <Sparkles className="w-6 h-6 text-[var(--accent-hover)]" />
                </div>
                <div className="text-[15px] sm:text-[16px] font-bold text-white">Release to Queue Items</div>
                <div className="text-[11.5px] sm:text-[12px] text-white/65">
                  Images, layered PSDs, multi-page PDFs & folders
                </div>
              </Glass>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Live Docked Inspector Strip */}
      <Glass
        variant="regular"
        className="px-2.5 sm:px-3 py-2 flex items-center justify-between gap-2 sm:gap-3"
        style={{ borderRadius: 16, "--lg-blur": "var(--it-glass-blur, 8px)" }}
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-black/40 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
            {activeItem ? (
              <img
                src={previewUrl(activeItem.path, 120)}
                alt={activeItem.name}
                draggable={false}
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <Eye className="w-4 h-4 text-white/35" />
            )}
          </div>
          <div className="min-w-0">
            {activeItem ? (
              <>
                <div className="text-[12px] font-semibold text-white truncate">{activeItem.name}</div>
                <div className="text-[10.5px] sm:text-[11px] text-white/55 truncate">
                  {[activeItem.dims && `${activeItem.dims} px`, activeItem.mode, activeItem.size_str]
                    .filter(Boolean)
                    .join("  •  ")}
                </div>
              </>
            ) : (
              <div className="text-[11.5px] sm:text-[12px] text-white/50 truncate">
                Select any queued asset to inspect preview
              </div>
            )}
          </div>
        </div>

        <Button
          size="sm"
          icon={<Eye />}
          disabled={!activeItem}
          onClick={() => activeItem && onPreviewFile(activeItem.path)}
          className="shrink-0"
        >
          <span className="hidden min-[440px]:inline">Full Preview</span>
        </Button>
      </Glass>

      {/* Output Bar (wraps gracefully on tiny screens) */}
      <Glass
        variant="regular"
        className="px-3 sm:px-3.5 py-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2"
        style={{ borderRadius: 16, "--lg-blur": "var(--it-glass-blur, 8px)" }}
      >
        <div className="flex items-center gap-2 min-w-[160px] flex-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-hover)] shrink-0">
            Output
          </span>
          <FolderOpen className="w-4 h-4 text-white/55 shrink-0" />
          <span
            title={outputDir || "No folder chosen"}
            className={`text-[12px] truncate ${outputDir ? "text-white font-medium" : "text-white/45"}`}
          >
            {outputDir || "Choose destination folder..."}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 ml-auto shrink-0">
          <div className="shrink-0 whitespace-nowrap">
            <GlassSwitch checked={autoOpen} onChange={onSetAutoOpen} label="Auto-open" />
          </div>

          <Button size="sm" variant="filled" onClick={onBrowseOutputDir}>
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
    </div>
  );
}

export default React.memo(QueuePane);

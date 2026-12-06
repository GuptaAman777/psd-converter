import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ZoomIn, ZoomOut, RotateCcw, ChevronLeft, ChevronRight,
  Move, Trash2, AlertTriangle
} from "lucide-react";
import { apiPost, previewUrl } from "../api/client";
import { Modal, Glass, Button, Select } from "./GlassPrimitives";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 8;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/** Shared GPU zoom-to-cursor & click-drag pan controller for image inspection viewports. */
function useZoomPan(viewportRef, activeKey, minZoom = MIN_ZOOM, maxZoom = MAX_ZOOM) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  const stateRef = useRef({ zoom: 1, pan: { x: 0, y: 0 } });
  stateRef.current = { zoom, pan };

  const panDragRef = useRef({ active: false, pointerId: null, startX: 0, startY: 0, origX: 0, origY: 0 });

  const clampPan = useCallback(
    (nx, ny, nextZoom) => {
      const el = viewportRef.current;
      if (!el) return { x: nx, y: ny };
      const rect = el.getBoundingClientRect();
      const maxX = Math.max(120, rect.width * Math.max(0.6, nextZoom * 0.55));
      const maxY = Math.max(120, rect.height * Math.max(0.6, nextZoom * 0.55));
      return { x: clamp(nx, -maxX, maxX), y: clamp(ny, -maxY, maxY) };
    },
    [viewportRef]
  );

  const applyZoom = useCallback(
    (computeNext, anchorClient = null) => {
      const { zoom: prevZoom, pan: prevPan } = stateRef.current;
      const nextZoom = clamp(Number(computeNext(prevZoom).toFixed(3)), minZoom, maxZoom);
      if (nextZoom === prevZoom) return;

      const ratio = nextZoom / prevZoom;
      let ox = 0;
      let oy = 0;
      if (anchorClient && viewportRef.current) {
        const rect = viewportRef.current.getBoundingClientRect();
        ox = anchorClient.x - (rect.left + rect.width / 2);
        oy = anchorClient.y - (rect.top + rect.height / 2);
      }

      const rawX = ox - (ox - prevPan.x) * ratio;
      const rawY = oy - (oy - prevPan.y) * ratio;
      const nextPan = clampPan(rawX, rawY, nextZoom);
      setZoom(nextZoom);
      setPan(nextPan);
    },
    [clampPan, maxZoom, minZoom, viewportRef]
  );

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    resetView();
  }, [activeKey, resetView]);

  // Attach non-passive wheel listener so wheel zoom never scrolls background or emits passive warnings
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
      applyZoom((z) => z * factor, { x: e.clientX, y: e.clientY });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [viewportRef, applyZoom, activeKey]);

  const startPan = useCallback((e) => {
    if (e.button !== undefined && e.button !== 0) return;
    panDragRef.current = {
      active: true,
      pointerId: e.pointerId ?? null,
      startX: e.clientX,
      startY: e.clientY,
      origX: stateRef.current.pan.x,
      origY: stateRef.current.pan.y,
    };
    setIsPanning(true);
    try {
      e.currentTarget?.setPointerCapture?.(e.pointerId);
    } catch {
      // ignore synthetic events
    }
  }, []);

  const movePan = useCallback(
    (e) => {
      const d = panDragRef.current;
      if (!d.active) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      setPan(clampPan(d.origX + dx, d.origY + dy, stateRef.current.zoom));
    },
    [clampPan]
  );

  const endPan = useCallback((e) => {
    if (!panDragRef.current.active) return;
    panDragRef.current.active = false;
    setIsPanning(false);
    try {
      if (panDragRef.current.pointerId != null) {
        e.currentTarget?.releasePointerCapture?.(panDragRef.current.pointerId);
      }
    } catch {
      // ignore
    }
  }, []);

  return {
    zoom,
    pan,
    isPanning,
    zoomIn: () => applyZoom((z) => z * 1.25),
    zoomOut: () => applyZoom((z) => z / 1.25),
    resetView,
    startPan,
    movePan,
    endPan,
  };
}

export function QuickPreviewModal({ filePath, onClose }) {
  const stageRef = useRef(null);
  const { zoom, pan, isPanning, zoomIn, zoomOut, resetView, startPan, movePan, endPan } = useZoomPan(
    stageRef,
    filePath || ""
  );

  return (
    <Modal
      open={Boolean(filePath)}
      onOpenChange={(o) => !o && onClose()}
      size="sm"
      title={filePath ? filePath.split(/[/\\]/).pop() : "Preview"}
      closeButton
      action={
        <div className="flex items-center gap-1.5">
          <Button icon={<ZoomOut />} onClick={zoomOut} title="Zoom out" aria-label="Zoom out" />
          <span className="text-[12px] font-semibold w-12 text-center tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <Button icon={<ZoomIn />} onClick={zoomIn} title="Zoom in" aria-label="Zoom in" />
          <Button icon={<RotateCcw />} onClick={resetView} title="Reset zoom & pan" aria-label="Reset zoom" />
        </div>
      }
      style={{
        "--lg-modal-width": "min(94vw, 64rem)",
        "--lg-modal-height": "min(90vh, 52rem)",
      }}
    >
      <div
        ref={stageRef}
        data-testid="quick-preview-stage"
        onPointerDown={startPan}
        onPointerMove={movePan}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        onDoubleClick={resetView}
        className={`relative h-[70vh] rounded-2xl overflow-hidden flex items-center justify-center p-4 bg-black/40 select-none touch-none ${
          isPanning ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <div
          data-glisse-backdrop=""
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transition: isPanning ? "none" : "transform 0.14s cubic-bezier(0.22,1,0.36,1)",
          }}
          className="w-full h-full flex items-center justify-center pointer-events-none"
        >
          {filePath && (
            <img
              src={previewUrl(filePath, 1800)}
              alt="Preview"
              draggable={false}
              className="max-h-full max-w-full object-contain rounded-xl shadow-2xl"
            />
          )}
        </div>

        <Glass
          variant="clear"
          data-glisse-refraction="off"
          className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 text-[10.5px] text-white/90 flex items-center gap-1.5 whitespace-nowrap"
          style={{ borderRadius: 999 }}
        >
          <Move className="w-3 h-3 text-[var(--accent-hover)]" />
          <span>Scroll to zoom • Drag to pan • Double-click to reset</span>
        </Glass>
      </div>
    </Modal>
  );
}

function formatBatchTime(ts) {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  } catch {
    return "";
  }
}

export function CompareModal({
  open,
  pairs = [],
  batches = null,
  activeBatchId = "",
  onSelectBatch,
  onRemovePair,
  onRemoveBatch,
  onClose,
}) {
  const [idx, setIdx] = useState(0);
  const [splitPct, setSplitPct] = useState(50);
  const [isSplitting, setIsSplitting] = useState(false);
  const [existsMap, setExistsMap] = useState({});
  const [loadFailed, setLoadFailed] = useState({});

  const stageRef = useRef(null);
  const splitDragRef = useRef(false);

  const batchList = useMemo(() => {
    if (Array.isArray(batches) && batches.length > 0) return batches;
    if (Array.isArray(pairs) && pairs.length > 0) {
      return [{ id: "default", workspace: "recent", createdAt: 0, pairs }];
    }
    return [];
  }, [batches, pairs]);

  const activeBatch = useMemo(() => {
    if (batchList.length === 0) return null;
    return batchList.find((b) => b.id === activeBatchId) || batchList[0];
  }, [batchList, activeBatchId]);

  const list = activeBatch?.pairs?.length ? activeBatch.pairs : [];
  const safeIdx = Math.min(idx, Math.max(0, list.length - 1));
  const current = list[safeIdx];
  const activeKey = open
    ? `${activeBatch?.id || ""}:${safeIdx}:${current?.before || ""}:${current?.after || ""}`
    : "closed";

  useEffect(() => {
    setIdx(0);
    setLoadFailed({});
  }, [activeBatch?.id]);

  useEffect(() => {
    if (open) setLoadFailed({});
  }, [open]);

  // Verify on-disk existence of pairs whenever Compare opens or batch changes
  const batchPathsKey = useMemo(() => {
    const all = [];
    for (const p of list) {
      if (p.before) all.push(p.before);
      if (p.after) all.push(p.after);
    }
    return all.join("\n");
  }, [list]);

  useEffect(() => {
    if (!open || !batchPathsKey) return;
    let cancelled = false;
    const uniquePaths = Array.from(new Set(batchPathsKey.split("\n").filter(Boolean)));
    apiPost("/api/check-paths", { paths: uniquePaths })
      .then((res) => {
        if (!cancelled && res?.exists) {
          setExistsMap(res.exists);
        }
      })
      .catch(() => {
        // fallback cleanly to image load status
      });
    return () => {
      cancelled = true;
    };
  }, [open, activeBatch?.id, batchPathsKey]);

  const { zoom, pan, isPanning, zoomIn, zoomOut, resetView, startPan, movePan, endPan } = useZoomPan(
    stageRef,
    activeKey
  );

  const batchItems = useMemo(
    () =>
      batchList.map((b, i) => {
        const tag = i === 0 ? "Latest" : `Batch #${batchList.length - i}`;
        const ws = (b.workspace || "job").toUpperCase();
        const ts = formatBatchTime(b.createdAt);
        return {
          value: b.id,
          label: `${tag} • ${ws} (${b.pairs.length})${ts ? ` • ${ts}` : ""}`,
        };
      }),
    [batchList]
  );

  if (!open) return null;

  const beforeExists = current
    ? existsMap[current.before] !== false && !loadFailed[`before:${current.before}`]
    : false;
  const afterExists = current
    ? existsMap[current.after] !== false && !loadFailed[`after:${current.after}`]
    : false;
  const currentAvailable = Boolean(current && beforeExists && afterExists);

  const handleDeleteCurrentPair = () => {
    if (!activeBatch) return;
    if (onRemovePair) {
      onRemovePair(activeBatch.id, safeIdx);
      setIdx((prev) => Math.max(0, Math.min(prev, list.length - 2)));
    }
  };

  const handleDeleteCurrentBatch = () => {
    if (!activeBatch) return;
    onRemoveBatch?.(activeBatch.id);
    setIdx(0);
  };

  const updateSplit = (clientX) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setSplitPct(clamp(pct, 2, 98));
  };

  const handleStagePointerDown = (e) => {
    if (splitDragRef.current) return;
    startPan(e);
  };

  const handleStagePointerMove = (e) => {
    if (splitDragRef.current) {
      updateSplit(e.clientX);
      return;
    }
    movePan(e);
  };

  const handleStagePointerUp = (e) => {
    if (splitDragRef.current) {
      splitDragRef.current = false;
      setIsSplitting(false);
    }
    endPan(e);
  };

  const layerTransformStyle = {
    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
    transition: isPanning ? "none" : "transform 0.12s cubic-bezier(0.22,1,0.36,1)",
  };

  const cacheBust = activeBatch?.createdAt || activeBatch?.id || "1";

  return (
    <Modal
      open={Boolean(open)}
      onOpenChange={(o) => !o && onClose()}
      size="sm"
      title={
        current
          ? `Compare (${safeIdx + 1}/${list.length}) — ${current.before.split(/[/\\]/).pop()}`
          : "Before / After Visual Inspector"
      }
      closeButton
      action={
        <div className="flex flex-wrap items-center gap-1.5">
          {batchList.length > 0 && (
            <div className="flex items-center gap-1">
              <Select
                aria-label="Select comparison batch"
                data-testid="compare-batch-select"
                items={batchItems}
                value={activeBatch?.id || ""}
                onValueChange={(v) => onSelectBatch?.(v)}
                className="max-w-[220px]"
              />
              {onRemoveBatch && activeBatch && (
                <Button
                  destructive
                  icon={<Trash2 />}
                  onClick={handleDeleteCurrentBatch}
                  data-testid="compare-delete-batch-btn"
                  title="Delete this batch from Compare history"
                  aria-label="Delete current batch"
                />
              )}
            </div>
          )}

          {list.length > 1 && (
            <>
              <Button icon={<ChevronLeft />} onClick={() => setIdx((i) => Math.max(0, i - 1))} aria-label="Previous pair" />
              <Button icon={<ChevronRight />} onClick={() => setIdx((i) => Math.min(list.length - 1, i + 1))} aria-label="Next pair" />
            </>
          )}

          <Button icon={<ZoomOut />} onClick={zoomOut} title="Zoom out" aria-label="Zoom out" />
          <span
            data-testid="compare-zoom-label"
            className="text-[12px] font-semibold w-12 text-center tabular-nums"
          >
            {Math.round(zoom * 100)}%
          </span>
          <Button icon={<ZoomIn />} onClick={zoomIn} title="Zoom in" aria-label="Zoom in" />
          <Button icon={<RotateCcw />} onClick={resetView} title="Reset zoom & position" aria-label="Reset zoom" />
        </div>
      }
      style={{
        "--lg-modal-width": "min(96vw, 72rem)",
        "--lg-modal-height": "min(92vh, 56rem)",
      }}
    >
      <div
        ref={stageRef}
        data-testid="compare-stage"
        onPointerDown={currentAvailable ? handleStagePointerDown : undefined}
        onPointerMove={currentAvailable ? handleStagePointerMove : undefined}
        onPointerUp={currentAvailable ? handleStagePointerUp : undefined}
        onPointerCancel={currentAvailable ? handleStagePointerUp : undefined}
        onDoubleClick={currentAvailable ? resetView : undefined}
        className={`relative h-[72vh] rounded-2xl bg-black/50 overflow-hidden select-none touch-none ${
          !currentAvailable
            ? "cursor-default"
            : isSplitting
            ? "cursor-ew-resize"
            : isPanning
            ? "cursor-grabbing"
            : "cursor-grab"
        }`}
      >
        {current && !currentAvailable ? (
          <div
            data-testid="compare-missing-files"
            className="h-full flex items-center justify-center p-4 sm:p-8"
          >
            <Glass variant="regular" className="max-w-lg w-full p-5 sm:p-6 space-y-4 text-center" style={{ borderRadius: 20 }}>
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center mx-auto text-amber-300">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="text-[15px] font-bold text-white">Files Not Available</div>
                <p className="text-[12px] text-white/65 leading-relaxed">
                  One or both files for this comparison were deleted or moved from disk.
                </p>
              </div>

              <div className="rounded-xl bg-black/35 border border-white/10 p-3 text-left space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white/60">Original:</span>
                  <span className={beforeExists ? "text-emerald-300 font-semibold" : "text-rose-300 font-semibold"}>
                    {beforeExists ? "Available" : "Deleted / Missing"}
                  </span>
                </div>
                <div className="truncate text-white/45 font-mono" title={current.before}>
                  {current.before}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                  <span className="font-semibold text-white/60">Processed:</span>
                  <span className={afterExists ? "text-emerald-300 font-semibold" : "text-rose-300 font-semibold"}>
                    {afterExists ? "Available" : "Deleted / Missing"}
                  </span>
                </div>
                <div className="truncate text-white/45 font-mono" title={current.after}>
                  {current.after}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {onRemovePair && (
                  <Button
                    destructive
                    icon={<Trash2 />}
                    onClick={handleDeleteCurrentPair}
                    data-testid="compare-delete-pair-btn"
                  >
                    Delete from Compare
                  </Button>
                )}
                {onRemoveBatch && activeBatch && list.length > 1 && (
                  <Button onClick={handleDeleteCurrentBatch}>
                    Delete Whole Batch
                  </Button>
                )}
              </div>
            </Glass>
          </div>
        ) : current ? (
          <>
            <div data-glisse-backdrop="" className="absolute inset-0 pointer-events-none">
              <div
                data-testid="compare-after-layer"
                style={layerTransformStyle}
                className="absolute inset-0 flex items-center justify-center p-4 sm:p-6 pointer-events-none"
              >
                <img
                  src={previewUrl(current.after, 2200, cacheBust)}
                  alt="After"
                  draggable={false}
                  onError={() => setLoadFailed((p) => ({ ...p, [`after:${current.after}`]: true }))}
                  className="max-h-full max-w-full object-contain"
                />
              </div>

              <div
                style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                className="absolute inset-0 pointer-events-none"
              >
                <div
                  data-testid="compare-before-layer"
                  style={layerTransformStyle}
                  className="w-full h-full flex items-center justify-center p-4 sm:p-6"
                >
                  <img
                    src={previewUrl(current.before, 2200, cacheBust)}
                    alt="Before"
                    draggable={false}
                    onError={() => setLoadFailed((p) => ({ ...p, [`before:${current.before}`]: true }))}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
            </div>

            <div
              data-testid="compare-divider"
              style={{ left: `${splitPct}%` }}
              onPointerDown={(e) => {
                e.stopPropagation();
                splitDragRef.current = true;
                setIsSplitting(true);
                updateSplit(e.clientX);
                try {
                  stageRef.current?.setPointerCapture?.(e.pointerId);
                } catch {
                  // ignore
                }
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                setSplitPct(50);
              }}
              title="Drag to slide Before / After • Double-click to center divider"
              className="absolute top-0 bottom-0 -translate-x-1/2 w-7 flex items-center justify-center cursor-ew-resize z-20"
            >
              <div className="w-0.5 h-full bg-white/85 shadow-[0_0_16px_rgba(255,255,255,0.8)] pointer-events-none" />
              <Glass
                variant="clear"
                interactive
                className="absolute top-1/2 -translate-y-1/2 flex items-center justify-center text-white text-[13px] font-bold pointer-events-none"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  "--lg-glass-depth": "0.85",
                  "--lg-glass-bend": "4.2",
                  "--lg-glass-dispersion": "1.6",
                  "--lg-rim-shine": "0.7",
                }}
              >
                ⇄
              </Glass>
            </div>

            <Glass
              variant="clear"
              data-glisse-refraction="off"
              className="pointer-events-none absolute top-3 sm:top-4 left-3 sm:left-4 px-3 py-1 text-[10.5px] sm:text-[11px] font-bold text-white z-10"
              style={{ borderRadius: 999 }}
            >
              BEFORE • ORIGINAL
            </Glass>
            <Glass
              variant="clear"
              data-glisse-refraction="off"
              tint="var(--accent)"
              className="pointer-events-none absolute top-3 sm:top-4 right-3 sm:right-4 px-3 py-1 text-[10.5px] sm:text-[11px] font-bold text-white z-10"
              style={{ borderRadius: 999 }}
            >
              AFTER • PROCESSED
            </Glass>

            <Glass
              variant="clear"
              data-glisse-refraction="off"
              className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 text-[10.5px] text-white/90 flex items-center gap-1.5 whitespace-nowrap z-10"
              style={{ borderRadius: 999 }}
            >
              <Move className="w-3 h-3 text-[var(--accent-hover)]" />
              <span className="hidden sm:inline">Scroll to zoom • Drag image to pan • Drag ⇄ divider to split • Double-click to reset</span>
              <span className="sm:hidden">Scroll zoom • Drag pan • ⇄ split</span>
            </Glass>
          </>
        ) : (
          <div className="h-full flex items-center justify-center text-center text-white/50 text-[14px] px-4">
            No processed image pairs recorded yet in this session.
          </div>
        )}
      </div>
    </Modal>
  );
}

import React, { useMemo, useState } from "react";
import {
  RefreshCw, Download, CheckCircle2, AlertCircle, ArrowRight
} from "lucide-react";
import { previewUrl } from "../api/client";
import {
  Modal,
  Button,
  SearchField,
  SegmentedControl,
} from "./GlassPrimitives";

export default function QueueRoutingModal({
  open,
  onClose,
  modeLabel = "Auto Detect",
  analyzing = false,
  routeError = "",
  routeSummary,
  missingModels = [],
  onRefresh,
  onInstallModel,
}) {
  const [filterKind, setFilterKind] = useState("all");
  const [query, setQuery] = useState("");

  const routes = routeSummary?.routes || [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return routes.filter((r) => {
      if (filterKind === "bw" && !r.analysis?.is_grayscale) return false;
      if (filterKind === "color" && (!r.analysis || r.analysis.is_grayscale)) return false;
      if (filterKind === "missing" && r.installed !== false) return false;
      if (q) {
        const hay = `${r.name} ${r.path} ${r.model_label || ""} ${r.model_id || ""} ${r.reason || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [routes, filterKind, query]);

  const filterItems = [
    { value: "all", label: `All (${routes.length})` },
    { value: "bw", label: `B&W (${routeSummary?.grayCount || 0})` },
    { value: "color", label: `Color (${routeSummary?.colorCount || 0})` },
    ...(missingModels.length > 0
      ? [{ value: "missing", label: `Missing (${missingModels.length})` }]
      : []),
  ];

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      size="sm"
      data-testid="queue-routing-modal"
      title={`Queue Routing Inspector • ${modeLabel}`}
      closeButton
      action={
        onRefresh ? (
          <Button
            icon={<RefreshCw />}
            loading={analyzing}
            onClick={onRefresh}
          >
            {analyzing ? "Scanning..." : "Re-scan"}
          </Button>
        ) : undefined
      }
      footer={
        missingModels.length > 0 && onInstallModel ? (
          <Button
            variant="filled"
            icon={<Download />}
            onClick={() => missingModels.forEach((mid) => onInstallModel(mid))}
          >
            Download All Missing ({missingModels.length})
          </Button>
        ) : (
          <Button variant="filled" onClick={onClose}>
            Done
          </Button>
        )
      }
      style={{
        "--lg-modal-width": "min(95vw, 64rem)",
        "--lg-modal-height": "min(88vh, 52rem)",
      }}
    >
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="no-scrollbar overflow-x-auto max-w-full">
            <SegmentedControl
              aria-label="Filter routed files"
              items={filterItems}
              value={filterKind}
              onValueChange={setFilterKind}
              style={{
                "--lg-tab-width": "116px",
                "--lg-thumb-inset": "3px",
                "--lg-lens-grow-x": "6px",
                "--lg-lens-grow-y": "6px",
              }}
            />
          </div>

          <SearchField
            aria-label="Filter filename or model"
            placeholder="Filter filename or model..."
            value={query}
            onValueChange={setQuery}
            className="w-full sm:w-64"
          />
        </div>

        {(routeSummary?.models || []).length > 0 && (
          <div className="rounded-2xl bg-black/25 border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/50 mr-1">
              Models Active:
            </span>
            {routeSummary.models.map((grp) => (
              <span
                key={grp.key}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/[0.07] border border-white/10 text-white/90"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    grp.installed ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span>
                  {grp.label}
                  {grp.chainLabel ? ` → ${grp.chainLabel}` : ""}
                </span>
                <span className="text-[var(--accent-hover)] font-bold">×{grp.count}</span>
              </span>
            ))}
          </div>
        )}

        {routeError && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/30 p-3 text-[12px] text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Routing analysis error: {routeError}</span>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-[12.5px] text-white/50">
            {analyzing ? "Inspecting queued images..." : "No matching files found."}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((r) => {
              const isBw = Boolean(r.analysis?.is_grayscale);
              const dims = r.analysis ? `${r.analysis.width}×${r.analysis.height}` : "—";
              return (
                <div
                  key={r.path}
                  className="rounded-2xl bg-white/[0.05] hover:bg-white/[0.075] border border-white/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={previewUrl(r.path, 96)}
                      alt=""
                      loading="lazy"
                      className="w-12 h-12 rounded-xl object-cover bg-black/40 border border-white/10 shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="text-[13px] font-bold text-white truncate" title={r.path}>
                        {r.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="px-2 py-0.5 rounded-full bg-white/10 text-white/80 font-semibold">
                          {dims} {r.analysis?.ext ? `• ${r.analysis.ext.toUpperCase()}` : ""}
                        </span>
                        {r.analysis && (
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold ${
                              isBw
                                ? "bg-zinc-500/25 text-zinc-200 border border-zinc-400/30"
                                : "bg-[var(--accent-soft)] text-[var(--accent-hover)] border border-[var(--accent)]/30"
                            }`}
                          >
                            {isBw
                              ? `B&W Manga → ${r.analysis.nearest_tier}p tier`
                              : "Color Artwork"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:items-end gap-1 shrink-0 sm:max-w-[52%]">
                    {r.error ? (
                      <span className="text-[11.5px] text-rose-300 font-semibold">{r.error}</span>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold text-[var(--accent-hover)]">
                          <span>{r.model_label || r.model_id}</span>
                          {r.chain_model_label && (
                            <>
                              <ArrowRight className="w-3.5 h-3.5 text-white/50" />
                              <span className="text-emerald-300">{r.chain_model_label}</span>
                            </>
                          )}
                          <span className="px-2 py-0.5 rounded-full bg-white/12 text-white text-[10.5px] font-bold">
                            {r.scale}x Out
                          </span>
                        </div>
                        <div className="text-[10.5px] font-mono text-white/55 truncate max-w-full" title={r.model_id}>
                          {r.model_id}
                          {r.chain_model_id ? ` + ${r.chain_model_id}` : ""}
                        </div>
                        <div className="flex items-center gap-2 text-[10.5px]">
                          <span className="text-white/60">{r.reason}</span>
                          {r.installed ? (
                            <span className="text-emerald-300 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              {r.source === "local" ? "Local" : "Ready"}
                            </span>
                          ) : (
                            onInstallModel && (
                              <Button
                                size="sm"
                                variant="filled"
                                icon={<Download />}
                                onClick={() => onInstallModel(r.model_id)}
                              >
                                Download
                              </Button>
                            )
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}

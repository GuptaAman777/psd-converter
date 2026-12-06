import React, { useMemo, useState } from "react";
import { Download, Trash2, CheckCircle2, ArrowUpRight, Sparkles } from "lucide-react";
import {
  Modal,
  Dialog,
  Button,
  Select,
  SearchField,
  SegmentedControl,
  Checkbox,
  Progress,
} from "./GlassPrimitives";

const ENGINE_FILTERS = [
  { value: "all", label: "All Packs" },
  { value: "realesr", label: "Upscayl / ESRGAN" },
  { value: "janai_ncnn", label: "JaNai NCNN" },
];

const SORT_OPTIONS = [
  { value: "recommended", label: "Sort: Recommended" },
  { value: "installed", label: "Sort: Installed First" },
  { value: "alpha", label: "Sort: Name (A–Z)" },
  { value: "size_asc", label: "Sort: Smallest First" },
  { value: "size_desc", label: "Sort: Largest First" },
];

export default function ModelManagerModal({
  open,
  onClose,
  catalog = [],
  downloadProgress = {},
  initialEngineFilter = "all",
  confirmInstall = true,
  confirmDelete = true,
  onSetConfirmInstall,
  onSetConfirmDelete,
  onInstall,
  onRemove,
  onUseModel,
}) {
  const [engineFilter, setEngineFilter] = useState(initialEngineFilter);
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("recommended");
  const [pendingAction, setPendingAction] = useState(null);
  const [dontAskAgain, setDontAskAgain] = useState(false);

  React.useEffect(() => {
    if (open) {
      setEngineFilter(initialEngineFilter || "all");
      setCat("All");
    }
  }, [open, initialEngineFilter]);

  const categories = useMemo(() => {
    const base = catalog.filter((m) => engineFilter === "all" || (m.engine || "realesr") === engineFilter);
    const seen = [];
    for (const m of base) {
      if (m.category && !seen.includes(m.category)) seen.push(m.category);
    }
    return ["All", ...seen];
  }, [catalog, engineFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = catalog.filter((m) => {
      if (engineFilter !== "all" && (m.engine || "realesr") !== engineFilter) return false;
      if (cat !== "All" && m.category !== cat) return false;
      if (q) {
        const hay = `${m.label} ${m.id} ${m.category} ${m.family || ""} ${m.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "alpha") {
      return [...list].sort((a, b) => a.label.localeCompare(b.label));
    }
    if (sortBy === "size_asc") {
      return [...list].sort((a, b) => (a.size_mb || 0) - (b.size_mb || 0) || a.label.localeCompare(b.label));
    }
    if (sortBy === "size_desc") {
      return [...list].sort((a, b) => (b.size_mb || 0) - (a.size_mb || 0) || a.label.localeCompare(b.label));
    }
    if (sortBy === "installed") {
      return [...list].sort((a, b) => Number(Boolean(b.installed)) - Number(Boolean(a.installed)) || a.label.localeCompare(b.label));
    }
    return list;
  }, [catalog, engineFilter, cat, query, sortBy]);

  const scopedCatalog = useMemo(
    () => catalog.filter((m) => engineFilter === "all" || (m.engine || "realesr") === engineFilter),
    [catalog, engineFilter]
  );
  const installedCount = scopedCatalog.filter((m) => m.installed).length;

  const requestInstall = (model) => {
    if (!confirmInstall) {
      onInstall(model.id);
      return;
    }
    setDontAskAgain(false);
    setPendingAction({ type: "install", model });
  };

  const requestDelete = (model) => {
    if (!confirmDelete) {
      onRemove(model.id);
      return;
    }
    setDontAskAgain(false);
    setPendingAction({ type: "delete", model });
  };

  const confirmPendingAction = () => {
    if (!pendingAction) return;
    const { type, model } = pendingAction;
    if (dontAskAgain) {
      if (type === "install") onSetConfirmInstall?.(false);
      else onSetConfirmDelete?.(false);
    }
    setPendingAction(null);
    if (type === "install") onInstall(model.id);
    else onRemove(model.id);
  };

  return (
    <>
      <Modal
        open={open}
        onOpenChange={(next) => !next && onClose()}
        size="md"
        data-testid="model-manager-modal"
        title="Additional AI Model Packs"
        closeButton
        action={
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-hover)] border border-[var(--accent)]/25 whitespace-nowrap">
            {installedCount} / {scopedCatalog.length} Installed
          </span>
        }
        style={{
          "--lg-modal-width": "min(94vw, 58rem)",
          "--lg-modal-height": "min(88vh, 52rem)",
        }}
      >
        <div className="space-y-3.5">
          {/* Filters & Sorting Toolbar (aligned with Main UI QueuePane toolbar) */}
          <div className="rounded-2xl border border-white/[0.09] bg-[var(--lg-within,rgba(255,255,255,0.035))] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="no-scrollbar overflow-x-auto max-w-full">
                <SegmentedControl
                  aria-label="Filter packs by engine"
                  size="md"
                  items={ENGINE_FILTERS}
                  value={engineFilter}
                  onValueChange={(v) => {
                    setEngineFilter(v);
                    setCat("All");
                  }}
                  style={{
                    "--lg-tab-width": "138px",
                    "--lg-thumb-inset": "2px",
                    "--lg-lens-grow-x": "6px",
                    "--lg-lens-grow-y": "6px",
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                <div className="min-w-[180px] sm:w-52">
                  <Select
                    aria-label="Sort AI models"
                    data-testid="model-sort-select"
                    size="md"
                    items={SORT_OPTIONS}
                    value={sortBy}
                    onValueChange={setSortBy}
                    className="w-full"
                  />
                </div>
                <SearchField
                  aria-label="Filter models"
                  size="md"
                  placeholder="Filter models..."
                  value={query}
                  onValueChange={setQuery}
                  className="flex-1 min-w-[160px] sm:w-52"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.07]">
              {categories.map((c) => {
                const isActiveCat = cat === c;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={isActiveCat}
                    onClick={() => setCat(c)}
                    className={`rounded-xl px-2.5 py-1 text-[11.5px] font-semibold transition-all cursor-pointer border ${
                      isActiveCat
                        ? "bg-[var(--accent)]/25 border-[var(--accent)] text-white shadow-[0_0_12px_var(--accent-soft)]"
                        : "bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.09] text-white/75 hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Model Cards Grid */}
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] py-12 px-6 text-center flex flex-col items-center gap-2">
              <Sparkles className="w-6 h-6 text-[var(--accent-hover)]" />
              <div className="text-[13.5px] font-bold text-white">No matching model packs</div>
              <div className="text-[12px] text-white/55">
                Try clearing the search query or switching category filters.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map((m) => {
                const prog = downloadProgress[m.id];
                const isBusy = m.downloading || prog?.status === "downloading";
                const pct = prog?.percent || 0;
                const hasError = prog?.status === "error";

                return (
                  <div
                    key={m.id}
                    data-testid={`model-card-${m.id}`}
                    className="rounded-2xl bg-[var(--lg-within,rgba(255,255,255,0.045))] border border-white/[0.09] hover:border-[var(--accent)]/40 p-3.5 flex flex-col justify-between gap-3 transition-colors"
                  >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-bold text-white truncate">{m.label}</div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-hover)] border border-[var(--accent)]/25">
                            {m.category}
                          </span>
                          <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-white/[0.06] text-white/75 border border-white/[0.08]">
                            {m.scale}x • {m.size_mb} MB
                          </span>
                        </div>
                      </div>

                      {m.installed && !isBusy && (
                        <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1 shrink-0">
                          <CheckCircle2 className="w-3 h-3" /> Ready
                        </span>
                      )}
                    </div>

                    <p className="text-[11.5px] text-white/70 mt-2 leading-relaxed">{m.description}</p>
                  </div>

                  <div className="space-y-2">
                    {isBusy && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[10.5px] text-white/70">
                          <span>{prog?.detail || "Downloading..."}</span>
                          <span className="tabular-nums font-bold">{pct}%</span>
                        </div>
                        <Progress aria-label={`Download ${m.label}`} value={pct} max={100} />
                      </div>
                    )}

                    {hasError && (
                      <div className="text-[11px] text-rose-300 truncate" title={prog.detail}>
                        Failed: {prog.detail}
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2">
                      {m.installed ? (
                        <>
                          {m.removable !== false && (
                            <Button
                              size="sm"
                              destructive
                              icon={<Trash2 />}
                              onClick={() => requestDelete(m)}
                            >
                              Remove
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="filled"
                            icon={<ArrowUpRight />}
                            onClick={() => onUseModel(m)}
                          >
                            {m.engine === "janai_ncnn" ? "Use in JaNai AI" : "Use in Upscaler"}
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="filled"
                          loading={isBusy}
                          icon={<Download />}
                          onClick={() => requestInstall(m)}
                        >
                          {isBusy ? "Downloading..." : `Download (${m.size_mb} MB)`}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
              })}
            </div>
          )}
        </div>
      </Modal>

      <Dialog
        open={Boolean(pendingAction)}
        onOpenChange={(o) => !o && setPendingAction(null)}
        data-testid="model-confirm-dialog"
        title={
          pendingAction?.type === "delete"
            ? "Delete Model Pack?"
            : "Download Model Pack?"
        }
        description={
          pendingAction?.type === "delete"
            ? `Removing "${pendingAction.model.label}" (${pendingAction.model.size_mb} MB) deletes it from local storage. You can re-download it anytime.`
            : pendingAction
            ? `Download and install "${pendingAction.model.label}" (${pendingAction.model.size_mb} MB) to your local NCNN models folder?`
            : ""
        }
        actions={
          <>
            <Button onClick={() => setPendingAction(null)}>Cancel</Button>
            <Button
              destructive={pendingAction?.type === "delete"}
              variant={pendingAction?.type === "delete" ? "glass" : "filled"}
              data-testid="model-confirm-proceed"
              onClick={confirmPendingAction}
            >
              {pendingAction?.type === "delete" ? "Yes, Delete Model" : "Yes, Install Model"}
            </Button>
          </>
        }
      >
        <label className="flex items-start gap-2.5 text-[11.5px] text-white/85 cursor-pointer select-none mt-3">
          <Checkbox
            checked={dontAskAgain}
            onCheckedChange={setDontAskAgain}
            data-testid="model-confirm-dont-ask"
          />
          <span>
            Never show again for{" "}
            {pendingAction?.type === "delete" ? "deleting" : "installing"} models{" "}
            <span className="text-white/50">(re-enable anytime in Settings)</span>
          </span>
        </label>
      </Dialog>
    </>
  );
}

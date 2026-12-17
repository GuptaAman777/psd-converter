import React, { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Cpu, CheckCircle2, XCircle, AlertTriangle, RotateCcw } from "lucide-react";

import {
  apiDelete,
  apiGet,
  apiPost,
  nativeBrowseFiles,
  nativeBrowseFolder,
  openExternalUrl,
  openFolderInOS,
  subscribeEvents,
} from "./api/client";
import LiquidBackdrop, { applyThemeCssVars } from "./components/LiquidBackdrop";
import FloatingDock from "./components/FloatingDock";
import QueuePane from "./components/QueuePane";
import ConverterWorkspace from "./components/ConverterWorkspace";
import UpscalerWorkspace from "./components/UpscalerWorkspace";
import DenoiserWorkspace from "./components/DenoiserWorkspace";
import JanaiWorkspace from "./components/JanaiWorkspace";
import StitcherWorkspace from "./components/StitcherWorkspace";
import SettingsWorkspace from "./components/SettingsWorkspace";
import ProgressHud from "./components/ProgressHud";
import { CompareModal, QuickPreviewModal } from "./components/CompareModal";
import ModelManagerModal from "./components/ModelManagerModal";
import { Modal, Button, GlassSlider, SegmentedControl } from "./components/GlassPrimitives";

function emptyWorkspaceQueue() {
  return { items: [], selectedMap: {}, outputDir: "", autoOpen: false };
}

class WorkspaceErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="h-full flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-rose-400/30 bg-rose-500/10 p-5 text-center space-y-3">
            <AlertTriangle className="w-7 h-7 text-rose-400 mx-auto" />
            <div className="text-[14px] font-bold text-white">Workspace Recovery</div>
            <div className="text-[12px] text-white/70 break-words">
              {this.state.error?.message || "An unexpected UI error occurred."}
            </div>
            <Button
              variant="filled"
              icon={<RotateCcw />}
              onClick={() => {
                this.setState({ error: null });
                this.props.onRecover?.();
              }}
            >
              Reset View
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [bootstrap, setBootstrap] = useState(null);
  const [activeTab, setActiveTab] = useState("converter");
  const [dockTab, setDockTab] = useState("converter");
  const [, startTabTransition] = useTransition();

  const switchTab = useCallback((nextTab) => {
    setDockTab(nextTab);
    startTabTransition(() => {
      setActiveTab(nextTab);
    });
  }, []);
  const [activeTheme, setActiveTheme] = useState("Blue (Default)");
  const [logs, setLogs] = useState([]);

  // Separate queues per workspace just like desktop workflow
  const [queues, setQueues] = useState({
    converter: emptyWorkspaceQueue(),
    upscaler: emptyWorkspaceQueue(),
    denoiser: emptyWorkspaceQueue(),
    janai: emptyWorkspaceQueue(),
  });
  const [previewRules, setPreviewRules] = useState({
    converter: { suffix: "", ext: "png" },
    upscaler: { suffix: "_2x", ext: "" },
    denoiser: { suffix: "_denoised", ext: "" },
    janai: { suffix: "_janai2x", ext: "" },
  });

  // Stitcher queue state
  const [stitchGroups, setStitchGroups] = useState([]);
  const [stitchSelectedIds, setStitchSelectedIds] = useState({});
  const [stitchOutputDir, setStitchOutputDir] = useState("");
  const [stitchAutoOpen, setStitchAutoOpen] = useState(false);

  // Modals & Streaming Job State
  const [activeJob, setActiveJob] = useState(null);
  const [completion, setCompletion] = useState(null);
  const [errorAlert, setErrorAlert] = useState("");
  const [compareBatches, setCompareBatches] = useState([]);
  const [activeCompareBatchId, setActiveCompareBatchId] = useState("");
  const [compareOpen, setCompareOpen] = useState(false);
  const [quickPreviewPath, setQuickPreviewPath] = useState("");
  const [gpuModalOpen, setGpuModalOpen] = useState(false);
  const [modelModalOpen, setModelModalOpen] = useState(false);
  const [modelModalEngine, setModelModalEngine] = useState("all");
  const [modelDownloads, setModelDownloads] = useState({});
  const [externalUpscaleModel, setExternalUpscaleModel] = useState(null);
  const [externalJanaiModel, setExternalJanaiModel] = useState(null);
  const [janaiPrefs, setJanaiPrefs] = useState({
    mode: "auto",
    autoScale: "2x",
    colorTier: "fdat_m",
    colorDenoiseMode: "auto",
    selectedWfId: "preset_mangajanai_2x",
    family: "SPAN",
    modelId: "2x_IllustrationJaNai_V3detail_SPAN_S_40k_fp16",
    postResizeMode: "Native",
    outputFormat: "Keep Original",
    customSuffix: "",
    conflictPolicy: "overwrite",
    tileSize: "Auto (0)",
    gpuId: "auto",
    useFp16: true,
  });
  const [dndResetTick, setDndResetTick] = useState(0);

  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const autoOpenRef = useRef({ converter: false, upscaler: false, denoiser: false, janai: false, stitcher: false });

  useEffect(() => {
    autoOpenRef.current = {
      converter: queues.converter.autoOpen,
      upscaler: queues.upscaler.autoOpen,
      denoiser: queues.denoiser.autoOpen,
      janai: queues.janai.autoOpen,
      stitcher: stitchAutoOpen,
    };
  }, [queues, stitchAutoOpen]);

  // Initial load from FastAPI backend
  useEffect(() => {
    applyThemeCssVars("Blue (Default)", {});
    apiGet("/api/bootstrap")
      .then((data) => {
        setBootstrap(data);
        const theme =
          data.settings?.theme === "Custom"
            ? "Custom"
            : data.current_theme || data.settings?.theme || "Blue (Default)";
        setActiveTheme(theme);
        applyThemeCssVars(theme, data.settings || {});
        setLogs(data.logs || []);
        const initCpu =
          data.settings?.compute_device === "cpu" || !data.vulkan_support;
        setJanaiPrefs((prev) => ({
          ...prev,
          gpuId: initCpu ? "-1" : "auto",
        }));
      })
      .catch((err) => setErrorAlert(`Backend connection failed: ${err.message}`));
  }, []);

  const mergeProbedFiles = useCallback((ws, probedList) => {
    if (!probedList || probedList.length === 0) return;
    setQueues((prev) => {
      const cur = prev[ws];
      const existing = new Set(cur.items.map((it) => it.path));
      const added = probedList.filter((it) => it.path && !existing.has(it.path));
      if (added.length === 0) return prev;
      const nextMap = { ...cur.selectedMap };
      for (const it of added) nextMap[it.path] = true;
      return {
        ...prev,
        [ws]: { ...cur, items: [...cur.items, ...added], selectedMap: nextMap },
      };
    });
  }, []);

  const handleDropPathsToWorkspace = useCallback(
    async (ws, paths) => {
      if (!paths || paths.length === 0) return;
      if (ws === "stitcher") {
        const resScan = await Promise.all(
          paths.map((p) => apiPost("/api/scan-folders", { folder: p, stitcher_mode: true }).catch(() => ({ groups: [] })))
        );
        const folderGroups = resScan.flatMap((r) => r.groups || []);
        const probeRes = await apiPost("/api/probe", { paths });
        const looseImgs = (probeRes.files || []).filter((f) =>
          ["png", "jpg", "jpeg", "webp", "bmp", "gif", "tiff", "tif"].includes(f.ext)
        );
        setStitchGroups((prev) => {
          const existingIds = new Set(prev.map((g) => g.id));
          const next = [...prev];
          for (const g of folderGroups) {
            if (!existingIds.has(g.id)) {
              next.push(g);
              existingIds.add(g.id);
            }
          }
          if (looseImgs.length > 0) {
            const vid = `virtual:Group ${next.length + 1}`;
            next.push({
              id: vid,
              name: vid.replace("virtual:", ""),
              is_virtual: true,
              files: looseImgs.map((x) => x.path),
              count: looseImgs.length,
              size_str: "",
            });
          }
          return next;
        });
        return;
      }

      const exts = bootstrap?.formats?.[ws === "converter" ? "input" : ws === "denoiser" ? "denoise" : "upscale"];
      const res = await apiPost("/api/probe", { paths, allowed_exts: exts });
      mergeProbedFiles(ws, res.files || []);
    },
    [bootstrap, mergeProbedFiles]
  );

  // WebSocket live event subscriber
  useEffect(() => {
    return subscribeEvents((msg) => {
      if (msg.type === "log") {
        setLogs((prev) => [...prev.slice(-299), { timestamp: msg.timestamp, level: msg.level, message: msg.message }]);
      } else if (msg.type === "progress") {
        setActiveJob({
          job_id: msg.job_id,
          workspace: msg.workspace,
          percent: msg.percent,
          eta: msg.eta,
          speed: msg.speed,
        });
      } else if (msg.type === "completed") {
        setActiveJob(null);
        if (msg.pairs && msg.pairs.length > 0) {
          const bid = msg.job_id || `batch_${Date.now()}`;
          const batchEntry = {
            id: bid,
            workspace: msg.workspace || "job",
            createdAt: Date.now(),
            pairs: msg.pairs,
          };
          setCompareBatches((prev) => [batchEntry, ...prev.filter((b) => b.id !== bid)].slice(0, 20));
          setActiveCompareBatchId(bid);
        }
        if (autoOpenRef.current[msg.workspace] && msg.output_dir) {
          openFolderInOS(msg.output_dir);
        } else {
          setCompletion(msg);
        }
      } else if (msg.type === "cancelled") {
        setActiveJob(null);
      } else if (msg.type === "error") {
        setActiveJob(null);
        setErrorAlert(msg.message || "Unknown processing error");
      } else if (msg.type === "dnd_drop" && Array.isArray(msg.paths)) {
        setDndResetTick((t) => t + 1);
        const tab = activeTabRef.current;
        const targetTab = ["converter", "upscaler", "denoiser", "janai", "stitcher"].includes(tab) ? tab : "converter";
        if (targetTab !== tab) switchTab(targetTab);
        handleDropPathsToWorkspace(targetTab, msg.paths);
      } else if (msg.type === "model_download" && msg.model_id) {
        setModelDownloads((prev) => ({
          ...prev,
          [msg.model_id]: {
            status: msg.status,
            percent: msg.percent ?? 0,
            detail: msg.detail || "",
          },
        }));
        if (Array.isArray(msg.catalog)) {
          setBootstrap((prev) => (prev ? { ...prev, model_catalog: msg.catalog } : prev));
        }
      }
    });
  }, [handleDropPathsToWorkspace, switchTab]);

  // Prevent WebView2 / browser navigation on global dragover/drop without blocking bubbling to document
  useEffect(() => {
    const preventDragNav = (e) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = "copy";
      }
    };
    const handleWindowDrop = (e) => {
      e.preventDefault();
      setDndResetTick((t) => t + 1);
    };
    const handleWindowDragEnd = () => setDndResetTick((t) => t + 1);

    window.addEventListener("dragenter", preventDragNav);
    window.addEventListener("dragover", preventDragNav);
    window.addEventListener("drop", handleWindowDrop);
    window.addEventListener("dragend", handleWindowDragEnd);
    window.addEventListener("blur", handleWindowDragEnd);
    return () => {
      window.removeEventListener("dragenter", preventDragNav);
      window.removeEventListener("dragover", preventDragNav);
      window.removeEventListener("drop", handleWindowDrop);
      window.removeEventListener("dragend", handleWindowDragEnd);
      window.removeEventListener("blur", handleWindowDragEnd);
    };
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const mapKeys = {
      1: "converter",
      2: "upscaler",
      3: "denoiser",
      4: "janai",
      5: "stitcher",
      6: "settings",
    };
    const onKey = (e) => {
      if (e.ctrlKey && mapKeys[e.key]) {
        e.preventDefault();
        switchTab(mapKeys[e.key]);
      } else if (e.ctrlKey && (e.key === "b" || e.key === "B")) {
        e.preventDefault();
        setCompareOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [switchTab]);

  const bootstrapRef = useRef(bootstrap);
  bootstrapRef.current = bootstrap;
  const queuesRef = useRef(queues);
  queuesRef.current = queues;
  const activeThemeRef = useRef(activeTheme);
  activeThemeRef.current = activeTheme;
  const stitchOutputDirRef = useRef(stitchOutputDir);
  stitchOutputDirRef.current = stitchOutputDir;

  const installModelPack = useCallback(async (modelId) => {
    setModelDownloads((prev) => {
      if (prev[modelId]?.status === "downloading") return prev;
      return {
        ...prev,
        [modelId]: { status: "downloading", percent: 2, detail: "Starting..." },
      };
    });
    try {
      await apiPost("/api/models/install", { model_id: modelId });
    } catch (err) {
      setModelDownloads((prev) => ({
        ...prev,
        [modelId]: { status: "error", percent: 0, detail: err.message || "Download failed" },
      }));
      setErrorAlert(err.message);
    }
  }, []);

  const handleBrowseFiles = useCallback(async (ws) => {
    const exts = bootstrapRef.current?.formats?.[ws === "converter" ? "input" : ws === "denoiser" ? "denoise" : "upscale"];
    const chosen = await nativeBrowseFiles(exts);
    if (chosen && chosen.length > 0) {
      const res = await apiPost("/api/probe", { paths: chosen, allowed_exts: exts });
      mergeProbedFiles(ws, res.files || []);
    }
  }, [mergeProbedFiles]);

  const handleBrowseFolder = useCallback(async (ws) => {
    const folder = await nativeBrowseFolder();
    if (folder) {
      const exts = bootstrapRef.current?.formats?.[ws === "converter" ? "input" : ws === "denoiser" ? "denoise" : "upscale"];
      const res = await apiPost("/api/scan-folders", { folder, allowed_exts: exts, stitcher_mode: false });
      mergeProbedFiles(ws, res.files || []);
    }
  }, [mergeProbedFiles]);

  const handleBrowseOutput = useCallback(async (ws) => {
    const folder = await nativeBrowseFolder();
    if (!folder) return;
    if (ws === "stitcher") {
      setStitchOutputDir(folder);
    } else {
      setQueues((prev) => ({
        ...prev,
        [ws]: { ...prev[ws], outputDir: folder },
      }));
    }
  }, []);

  const startWorkspaceJob = useCallback(async (ws, payload) => {
    setCompletion(null);
    setErrorAlert("");
    const q = queuesRef.current[ws];
    const selectedFiles = q ? q.items.filter((it) => q.selectedMap[it.path] !== false).map((it) => it.path) : [];
    const body =
      ws === "stitcher"
        ? { ...payload, output_dir: stitchOutputDirRef.current }
        : { ...payload, files: selectedFiles, output_dir: q.outputDir };

    try {
      const res = await apiPost("/api/jobs/start", { workspace: ws, payload: body });
      setActiveJob({ job_id: res.job_id, workspace: ws, percent: 2, eta: "Starting...", speed: "" });
    } catch (err) {
      setErrorAlert(err.message);
    }
  }, []);

  const handleCancelJob = useCallback(async (jobId) => {
    try {
      await apiPost("/api/jobs/cancel", { job_id: jobId });
    } catch {
      // ignore
    }
    setActiveJob(null);
  }, []);

  const settingsSeqRef = useRef(0);

  const handleChangeTheme = useCallback(async (themeName) => {
    const seq = ++settingsSeqRef.current;
    setActiveTheme(themeName);
    const mergedSettings = { ...(bootstrapRef.current?.settings || {}), theme: themeName };
    applyThemeCssVars(themeName, mergedSettings);
    setBootstrap((prev) => (prev ? { ...prev, current_theme: themeName, settings: mergedSettings } : prev));
    try {
      const res = await apiPost("/api/settings", { settings: { theme: themeName } });
      if (seq === settingsSeqRef.current && res?.settings) {
        setBootstrap((prev) => (prev ? { ...prev, settings: res.settings } : prev));
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSaveSettings = useCallback(async (patch) => {
    const seq = ++settingsSeqRef.current;
    const mergedSettings = { ...(bootstrapRef.current?.settings || {}), ...patch };
    applyThemeCssVars(activeThemeRef.current, mergedSettings);
    setBootstrap((prev) => (prev ? { ...prev, settings: mergedSettings } : prev));
    try {
      const res = await apiPost("/api/settings", { settings: patch });
      if (seq === settingsSeqRef.current && res?.settings) {
        setBootstrap((prev) => (prev ? { ...prev, settings: res.settings } : prev));
      }
    } catch (err) {
      setErrorAlert(err.message);
    }
  }, []);

  const computeDevice =
    bootstrap?.settings?.compute_device === "cpu" || !bootstrap?.vulkan_support
      ? "cpu"
      : "gpu";
  const maxCpuCores = Math.max(1, Number(bootstrap?.cpu_info?.cores || 4));
  const [localCpuThreads, setLocalCpuThreads] = useState(0);
  const cpuThreadTimerRef = useRef(null);

  useEffect(() => {
    const savedThreads = Number(bootstrap?.settings?.cpu_threads ?? 0);
    if (Number.isFinite(savedThreads)) {
      setLocalCpuThreads(Math.max(0, Math.min(maxCpuCores, savedThreads)));
    }
  }, [bootstrap?.settings?.cpu_threads, maxCpuCores]);

  useEffect(() => {
    return () => {
      if (cpuThreadTimerRef.current) clearTimeout(cpuThreadTimerRef.current);
    };
  }, []);

  const gpuShortLabel = useMemo(() => {
    const gpus = bootstrap?.gpus || [];
    if (gpus.length && bootstrap?.vulkan_support) {
      return gpus[0].replace("AMD Radeon ", "").replace("NVIDIA GeForce ", "").trim();
    }
    return "No Vulkan GPU";
  }, [bootstrap]);

  const cpuShortLabel = bootstrap?.cpu_info?.short_name || "CPU";
  const hardwareDockLabel = computeDevice === "cpu" ? cpuShortLabel : gpuShortLabel;

  const handleSelectComputeDevice = (mode) => {
    const target = mode === "cpu" || !bootstrap?.vulkan_support ? "cpu" : "gpu";
    handleSaveSettings({ compute_device: target });
    setJanaiPrefs((prev) => ({
      ...prev,
      gpuId: target === "cpu" ? "-1" : "auto",
    }));
  };

  const handleChangeCpuThreads = (nextVal, immediate = false) => {
    const clamped = Math.max(0, Math.min(maxCpuCores, Math.round(Number(nextVal) || 0)));
    setLocalCpuThreads(clamped);
    if (cpuThreadTimerRef.current) clearTimeout(cpuThreadTimerRef.current);
    if (immediate) {
      handleSaveSettings({ cpu_threads: clamped });
    } else {
      cpuThreadTimerRef.current = setTimeout(() => {
        handleSaveSettings({ cpu_threads: clamped });
      }, 220);
    }
  };

  const isQueueTab = ["converter", "upscaler", "denoiser", "janai"].includes(activeTab);
  const queueTabKey = isQueueTab ? activeTab : "converter";
  const currentQ = queues[queueTabKey];

  const selectedCounts = useMemo(
    () => ({
      converter: queues.converter.items.filter((it) => queues.converter.selectedMap[it.path] !== false).length,
      upscaler: queues.upscaler.items.filter((it) => queues.upscaler.selectedMap[it.path] !== false).length,
      denoiser: queues.denoiser.items.filter((it) => queues.denoiser.selectedMap[it.path] !== false).length,
      janai: queues.janai.items.filter((it) => queues.janai.selectedMap[it.path] !== false).length,
    }),
    [queues]
  );

  const hasComparePairs = useMemo(
    () => compareBatches.some((b) => b.pairs.length > 0),
    [compareBatches]
  );

  const compareBatchesRef = useRef(compareBatches);
  compareBatchesRef.current = compareBatches;
  const activeCompareBatchIdRef = useRef(activeCompareBatchId);
  activeCompareBatchIdRef.current = activeCompareBatchId;

  const openCompareModal = useCallback(() => {
    const batches = compareBatchesRef.current;
    if (batches.length > 0 && !batches.some((b) => b.id === activeCompareBatchIdRef.current)) {
      setActiveCompareBatchId(batches[0].id);
    }
    setCompareOpen(true);
  }, []);

  const openGpuModal = useCallback(() => setGpuModalOpen(true), []);
  const openRepoGithub = useCallback(
    () => openExternalUrl("https://github.com/GuptaAman777/psd-converter"),
    []
  );
  const recoverToConverter = useCallback(() => switchTab("converter"), [switchTab]);

  const startConverterJob = useCallback((payload) => startWorkspaceJob("converter", payload), [startWorkspaceJob]);
  const startUpscalerJob = useCallback((payload) => startWorkspaceJob("upscaler", payload), [startWorkspaceJob]);
  const startDenoiserJob = useCallback((payload) => startWorkspaceJob("denoiser", payload), [startWorkspaceJob]);
  const startJanaiJob = useCallback((payload) => startWorkspaceJob("janai", payload), [startWorkspaceJob]);
  const startStitcherJob = useCallback((payload) => startWorkspaceJob("stitcher", payload), [startWorkspaceJob]);

  const openUpscalerModels = useCallback(() => {
    setModelModalEngine("realesr");
    setModelModalOpen(true);
  }, []);
  const openJanaiModels = useCallback(() => {
    setModelModalEngine("janai_ncnn");
    setModelModalOpen(true);
  }, []);
  const openAllModels = useCallback(() => {
    setModelModalEngine("all");
    setModelModalOpen(true);
  }, []);

  const queueTabKeyRef = useRef(queueTabKey);
  queueTabKeyRef.current = queueTabKey;

  const qAddFiles = useCallback(() => handleBrowseFiles(queueTabKeyRef.current), [handleBrowseFiles]);
  const qAddFolder = useCallback(() => handleBrowseFolder(queueTabKeyRef.current), [handleBrowseFolder]);
  const qDropPaths = useCallback((paths) => handleDropPathsToWorkspace(queueTabKeyRef.current, paths), [handleDropPathsToWorkspace]);
  const qToggleItem = useCallback((path, val) => {
    const k = queueTabKeyRef.current;
    setQueues((prev) => ({
      ...prev,
      [k]: { ...prev[k], selectedMap: { ...prev[k].selectedMap, [path]: val } },
    }));
  }, []);
  const qToggleAll = useCallback((val, visiblePaths) => {
    const k = queueTabKeyRef.current;
    setQueues((prev) => {
      const nextMap = { ...prev[k].selectedMap };
      for (const vp of visiblePaths) nextMap[vp] = val;
      return { ...prev, [k]: { ...prev[k], selectedMap: nextMap } };
    });
  }, []);
  const qRemoveItem = useCallback((path) => {
    const k = queueTabKeyRef.current;
    setQueues((prev) => ({
      ...prev,
      [k]: { ...prev[k], items: prev[k].items.filter((it) => it.path !== path) },
    }));
  }, []);
  const qRemoveUnchecked = useCallback(() => {
    const k = queueTabKeyRef.current;
    setQueues((prev) => ({
      ...prev,
      [k]: { ...prev[k], items: prev[k].items.filter((it) => prev[k].selectedMap[it.path] !== false) },
    }));
  }, []);
  const qClear = useCallback(() => {
    const k = queueTabKeyRef.current;
    setQueues((prev) => ({
      ...prev,
      [k]: { ...prev[k], items: [], selectedMap: {} },
    }));
  }, []);
  const qBrowseOutputDir = useCallback(() => handleBrowseOutput(queueTabKeyRef.current), [handleBrowseOutput]);
  const qOpenOutputDir = useCallback(() => openFolderInOS(queuesRef.current[queueTabKeyRef.current]?.outputDir), []);
  const qSetAutoOpen = useCallback((v) => {
    const k = queueTabKeyRef.current;
    setQueues((prev) => ({ ...prev, [k]: { ...prev[k], autoOpen: v } }));
  }, []);

  const stToggleGroup = useCallback((id, val) => setStitchSelectedIds((p) => ({ ...p, [id]: val })), []);
  const stAddFilesGroup = useCallback(async () => {
    const chosen = await nativeBrowseFiles(bootstrapRef.current?.formats?.upscale);
    if (chosen && chosen.length > 0) {
      setStitchGroups((prev) => [
        ...prev,
        {
          id: `virtual:Custom Set ${prev.length + 1}`,
          name: `Custom Set ${prev.length + 1}`,
          is_virtual: true,
          files: chosen,
          count: chosen.length,
        },
      ]);
    }
  }, []);
  const stAddFolderTree = useCallback(async () => {
    const folder = await nativeBrowseFolder();
    if (folder) handleDropPathsToWorkspace("stitcher", [folder]);
  }, [handleDropPathsToWorkspace, switchTab]);
  const stDropPaths = useCallback((paths) => handleDropPathsToWorkspace("stitcher", paths), [handleDropPathsToWorkspace]);
  const stRemoveGroup = useCallback((id) => setStitchGroups((prev) => prev.filter((g) => g.id !== id)), []);
  const stClearGroups = useCallback(() => {
    setStitchGroups([]);
    setStitchSelectedIds({});
  }, []);
  const stBrowseOutputDir = useCallback(() => handleBrowseOutput("stitcher"), [handleBrowseOutput]);
  const stOpenOutputDir = useCallback(() => openFolderInOS(stitchOutputDirRef.current), []);
  const stClearLogs = useCallback(() => setLogs([]), []);
  const isJobBusy = Boolean(activeJob);

  const janaiSelectedFiles = useMemo(() => {
    const q = queues.janai;
    if (!q || !q.items) return [];
    return q.items.filter((it) => q.selectedMap[it.path] !== false).map((it) => it.path);
  }, [queues.janai]);

  const updateConverterPreviewRule = useCallback(
    (rule) => setPreviewRules((p) => ({ ...p, converter: rule })),
    []
  );
  const updateUpscalerPreviewRule = useCallback(
    (rule) => setPreviewRules((p) => ({ ...p, upscaler: rule })),
    []
  );
  const updateDenoiserPreviewRule = useCallback(
    (rule) => setPreviewRules((p) => ({ ...p, denoiser: rule })),
    []
  );
  const updateJanaiPreviewRule = useCallback(
    (rule) => setPreviewRules((p) => ({ ...p, janai: rule })),
    []
  );
  const patchJanaiPrefs = useCallback(
    (patch) => setJanaiPrefs((prev) => ({ ...prev, ...patch })),
    []
  );

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden relative isolate">
      <LiquidBackdrop liquidGlass={bootstrap?.settings?.ui_liquid_glass === true} />

      <FloatingDock
        activeTab={dockTab}
        onSelectTab={switchTab}
        version={bootstrap?.version || "7.6"}
        gpuLabel={hardwareDockLabel}
        computeDevice={computeDevice}
        cpuThreads={localCpuThreads}
        cpuCores={maxCpuCores}
        vulkanOk={Boolean(bootstrap?.vulkan_support)}
        hasComparePairs={hasComparePairs}
        onOpenCompare={openCompareModal}
        onOpenGpuInfo={openGpuModal}
        onOpenGithub={openRepoGithub}
      />

      {/* Main Fluid Workspace Stage (persistent off-flow visibility layers — zero display:none thrashing) */}
      <main className="relative z-10 flex-1 min-h-0 p-2 sm:p-3 lg:p-3.5 pt-1.5 sm:pt-2 overflow-y-auto lg:overflow-hidden">
        <div className="max-w-[2200px] mx-auto h-auto lg:h-full relative">
          <WorkspaceErrorBoundary onRecover={recoverToConverter}>
            <div
              aria-hidden={!isQueueTab}
              inert={!isQueueTab}
              data-glisse-refraction={isQueueTab ? undefined : "off"}
              className={
                isQueueTab
                  ? "relative z-10 flex flex-col lg:flex-row gap-2.5 sm:gap-3.5 lg:h-full lg:min-h-0"
                  : "absolute inset-0 invisible pointer-events-none z-0 overflow-hidden"
              }
            >
              <div className="relative w-full lg:w-[378px] xl:w-[420px] 2xl:w-[456px] shrink-0 lg:h-full lg:min-h-0">
                <div
                  aria-hidden={activeTab !== "converter"}
                  inert={activeTab !== "converter"}
                  data-glisse-refraction={activeTab === "converter" ? undefined : "off"}
                  className={
                    activeTab === "converter"
                      ? "relative z-10 lg:h-full"
                      : "absolute inset-0 invisible pointer-events-none z-0 overflow-hidden"
                  }
                >
                  <ConverterWorkspace
                    bootstrap={bootstrap}
                    selectedCount={selectedCounts.converter}
                    outputDir={queues.converter.outputDir}
                    isBusy={isJobBusy}
                    onPreviewRuleChange={updateConverterPreviewRule}
                    onStart={startConverterJob}
                  />
                </div>

                <div
                  aria-hidden={activeTab !== "upscaler"}
                  inert={activeTab !== "upscaler"}
                  data-glisse-refraction={activeTab === "upscaler" ? undefined : "off"}
                  className={
                    activeTab === "upscaler"
                      ? "relative z-10 lg:h-full"
                      : "absolute inset-0 invisible pointer-events-none z-0 overflow-hidden"
                  }
                >
                  <UpscalerWorkspace
                    bootstrap={bootstrap}
                    selectedCount={selectedCounts.upscaler}
                    outputDir={queues.upscaler.outputDir}
                    isBusy={isJobBusy}
                    externalModelSelection={externalUpscaleModel}
                    onOpenModelManager={openUpscalerModels}
                    onPreviewRuleChange={updateUpscalerPreviewRule}
                    onStart={startUpscalerJob}
                  />
                </div>

                <div
                  aria-hidden={activeTab !== "denoiser"}
                  inert={activeTab !== "denoiser"}
                  data-glisse-refraction={activeTab === "denoiser" ? undefined : "off"}
                  className={
                    activeTab === "denoiser"
                      ? "relative z-10 lg:h-full"
                      : "absolute inset-0 invisible pointer-events-none z-0 overflow-hidden"
                  }
                >
                  <DenoiserWorkspace
                    bootstrap={bootstrap}
                    selectedCount={selectedCounts.denoiser}
                    outputDir={queues.denoiser.outputDir}
                    isBusy={isJobBusy}
                    onPreviewRuleChange={updateDenoiserPreviewRule}
                    onStart={startDenoiserJob}
                  />
                </div>

                <div
                  aria-hidden={activeTab !== "janai"}
                  inert={activeTab !== "janai"}
                  data-glisse-refraction={activeTab === "janai" ? undefined : "off"}
                  className={
                    activeTab === "janai"
                      ? "relative z-10 lg:h-full"
                      : "absolute inset-0 invisible pointer-events-none z-0 overflow-hidden"
                  }
                >
                  <JanaiWorkspace
                    bootstrap={bootstrap}
                    prefs={janaiPrefs}
                    onChangePrefs={patchJanaiPrefs}
                    selectedFiles={janaiSelectedFiles}
                    selectedCount={selectedCounts.janai}
                    outputDir={queues.janai.outputDir}
                    isBusy={isJobBusy}
                    externalModelSelection={externalJanaiModel}
                    downloadProgress={modelDownloads}
                    onInstallModel={installModelPack}
                    onSaveSettings={handleSaveSettings}
                    onOpenModelManager={openJanaiModels}
                    onPreviewRuleChange={updateJanaiPreviewRule}
                    onStart={startJanaiJob}
                  />
                </div>
              </div>

              <div className="flex-1 min-w-0 min-h-[420px] lg:min-h-0 lg:h-full">
                <QueuePane
                  items={currentQ.items}
                  selectedMap={currentQ.selectedMap}
                  outputDir={currentQ.outputDir}
                  autoOpen={currentQ.autoOpen}
                  previewRule={previewRules[queueTabKey]}
                  dndResetTick={dndResetTick}
                  onAddFiles={qAddFiles}
                  onAddFolder={qAddFolder}
                  onDropPaths={qDropPaths}
                  onToggleItem={qToggleItem}
                  onToggleAll={qToggleAll}
                  onRemoveItem={qRemoveItem}
                  onRemoveUnchecked={qRemoveUnchecked}
                  onClear={qClear}
                  onBrowseOutputDir={qBrowseOutputDir}
                  onOpenOutputDir={qOpenOutputDir}
                  onSetAutoOpen={qSetAutoOpen}
                  onPreviewFile={setQuickPreviewPath}
                />
              </div>
            </div>

            <div
              aria-hidden={activeTab !== "stitcher"}
              inert={activeTab !== "stitcher"}
              data-glisse-refraction={activeTab === "stitcher" ? undefined : "off"}
              className={
                activeTab === "stitcher"
                  ? "relative z-10 lg:h-full lg:min-h-0"
                  : "absolute inset-0 invisible pointer-events-none z-0 overflow-hidden"
              }
            >
              <StitcherWorkspace
                groups={stitchGroups}
                selectedGroupIds={stitchSelectedIds}
                outputDir={stitchOutputDir}
                autoOpen={stitchAutoOpen}
                isBusy={isJobBusy}
                dndResetTick={dndResetTick}
                onToggleGroup={stToggleGroup}
                onAddFilesGroup={stAddFilesGroup}
                onAddFolderTree={stAddFolderTree}
                onDropPaths={stDropPaths}
                onRemoveGroup={stRemoveGroup}
                onClearGroups={stClearGroups}
                onBrowseOutputDir={stBrowseOutputDir}
                onOpenOutputDir={stOpenOutputDir}
                onSetAutoOpen={setStitchAutoOpen}
                onPreviewFile={setQuickPreviewPath}
                onStart={startStitcherJob}
              />
            </div>

            <div
              aria-hidden={activeTab !== "settings"}
              inert={activeTab !== "settings"}
              data-glisse-refraction={activeTab === "settings" ? undefined : "off"}
              className={
                activeTab === "settings"
                  ? "relative z-10 lg:h-full lg:min-h-0"
                  : "absolute inset-0 invisible pointer-events-none z-0 overflow-hidden"
              }
            >
              <SettingsWorkspace
                bootstrap={bootstrap}
                activeTheme={activeTheme}
                onChangeTheme={handleChangeTheme}
                onSaveSettings={handleSaveSettings}
                logs={logs}
                onClearLogs={stClearLogs}
                onJumpToTab={switchTab}
                onOpenGpuInfo={openGpuModal}
                onOpenModelManager={openAllModels}
              />
            </div>
          </WorkspaceErrorBoundary>
        </div>
      </main>

      <ProgressHud
        activeJob={activeJob}
        completion={completion}
        errorAlert={errorAlert}
        liquidGlass={
          bootstrap?.settings?.ui_liquid_glass === true &&
          bootstrap?.settings?.progress_liquid_glass !== false
        }
        onCancel={handleCancelJob}
        onOpenFolder={openFolderInOS}
        onCompare={(pairs, meta) => {
          const bid = meta?.job_id || `batch_${Date.now()}`;
          if (pairs && pairs.length > 0) {
            setCompareBatches((prev) => {
              if (prev.some((b) => b.id === bid)) return prev;
              return [
                {
                  id: bid,
                  workspace: meta?.workspace || "job",
                  createdAt: Date.now(),
                  pairs,
                },
                ...prev,
              ].slice(0, 20);
            });
            setActiveCompareBatchId(bid);
          }
          setCompletion(null);
          setCompareOpen(true);
        }}
        onDismissComplete={() => setCompletion(null)}
        onDismissError={() => setErrorAlert("")}
      />

      <CompareModal
        open={compareOpen}
        batches={compareBatches}
        activeBatchId={activeCompareBatchId}
        onSelectBatch={(bid) => setActiveCompareBatchId(bid)}
        onRemovePair={(bid, pairIdx) => {
          setCompareBatches((prev) => {
            const next = prev
              .map((b) =>
                b.id === bid
                  ? { ...b, pairs: b.pairs.filter((_, i) => i !== pairIdx) }
                  : b
              )
              .filter((b) => b.pairs.length > 0);
            if (!next.some((b) => b.id === activeCompareBatchId)) {
              setActiveCompareBatchId(next[0]?.id || "");
            }
            return next;
          });
        }}
        onRemoveBatch={(bid) => {
          setCompareBatches((prev) => {
            const next = prev.filter((b) => b.id !== bid);
            if (activeCompareBatchId === bid) {
              setActiveCompareBatchId(next[0]?.id || "");
            }
            return next;
          });
        }}
        onClose={() => setCompareOpen(false)}
      />

      <QuickPreviewModal
        filePath={quickPreviewPath}
        onClose={() => setQuickPreviewPath("")}
      />

      <ModelManagerModal
        open={modelModalOpen}
        onClose={() => setModelModalOpen(false)}
        catalog={bootstrap?.model_catalog || []}
        downloadProgress={modelDownloads}
        initialEngineFilter={modelModalEngine}
        confirmInstall={bootstrap?.settings?.confirm_model_install !== false}
        confirmDelete={bootstrap?.settings?.confirm_model_delete !== false}
        onSetConfirmInstall={(val) => handleSaveSettings({ confirm_model_install: val })}
        onSetConfirmDelete={(val) => handleSaveSettings({ confirm_model_delete: val })}
        onInstall={installModelPack}
        onRemove={async (modelId) => {
          try {
            const res = await apiDelete(`/api/models/${encodeURIComponent(modelId)}`);
            setBootstrap((prev) => (prev ? { ...prev, model_catalog: res.models } : prev));
            setModelDownloads((prev) => {
              const next = { ...prev };
              delete next[modelId];
              return next;
            });
          } catch (err) {
            setErrorAlert(err.message);
          }
        }}
        onUseModel={(item) => {
          setModelModalOpen(false);
          if (item.engine === "janai_ncnn") {
            switchTab("janai");
            setExternalJanaiModel({ model_id: item.id, tick: Date.now() });
          } else {
            switchTab("upscaler");
            setExternalUpscaleModel({ model: item.engine || "realesr", style_model: item.id, tick: Date.now() });
          }
        }}
      />

      {/* Compute Hardware Switcher & AI Engines Modal */}
      <Modal
        open={gpuModalOpen}
        onOpenChange={setGpuModalOpen}
        size="md"
        data-testid="compute-device-modal"
        title="Compute Device & AI Engines"
        closeButton
        footer={
          <Button variant="filled" onClick={() => setGpuModalOpen(false)}>
            Done
          </Button>
        }
        style={{
          "--lg-modal-width": "min(94vw, 38rem)",
        }}
      >
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-white/55">
              Select Active Compute Backend
            </div>
            <SegmentedControl
              aria-label="Compute backend switcher"
              size="lg"
              value={computeDevice}
              onValueChange={handleSelectComputeDevice}
              items={[
                { value: "gpu", label: gpuShortLabel },
                { value: "cpu", label: cpuShortLabel },
              ]}
              style={{
                "--lg-tab-width": "clamp(155px, 24vw, 220px)",
                "--lg-thumb-inset": "2px",
                "--lg-lens-grow-x": "10px",
                "--lg-lens-grow-y": "6px",
              }}
            />
          </div>

          {computeDevice === "gpu" ? (
            <div className="rounded-2xl bg-[var(--lg-within,rgba(255,255,255,0.05))] border border-white/10 p-3.5 space-y-2 text-[12.5px]">
              <div className="font-semibold text-white/90 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  <span>Detected Physical Vulkan GPUs:</span>
                </span>
                <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  GPU Mode Active
                </span>
              </div>
              {(bootstrap?.gpus || []).length > 0 && bootstrap?.vulkan_support ? (
                bootstrap.gpus.map((g, i) => (
                  <div key={g} className="text-emerald-300 font-medium">
                    • GPU {i}: {g}
                  </div>
                ))
              ) : (
                <div className="text-amber-300">
                  No discrete Vulkan GPU reported — switch to {cpuShortLabel} CPU compute.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[var(--lg-within,rgba(255,255,255,0.05))] border border-white/10 p-3.5 space-y-3 text-[12.5px]">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-sky-400 shrink-0" />
                      <span className="truncate">{bootstrap?.cpu_info?.name || cpuShortLabel}</span>
                    </div>
                    <div className="text-[11px] text-white/55 mt-0.5">
                      {maxCpuCores} Logical Cores available on this system
                    </div>
                  </div>
                  <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 shrink-0">
                    CPU Mode Active
                  </span>
                </div>

                <div className="pt-2.5 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-white/85">
                      Assign CPU Cores
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        data-testid="cpu-threads-badge"
                        className="text-[11.5px] font-mono font-bold text-sky-300 px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-400/25 tabular-nums"
                      >
                        {localCpuThreads === 0
                          ? `Auto (All ${maxCpuCores})`
                          : `${localCpuThreads} / ${maxCpuCores} Cores`}
                      </span>
                      {localCpuThreads !== 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleChangeCpuThreads(0, true)}
                        >
                          Auto
                        </Button>
                      )}
                    </div>
                  </div>
                  <GlassSlider
                    label="Assign CPU Cores"
                    min={0}
                    max={maxCpuCores}
                    step={1}
                    value={localCpuThreads}
                    onChange={(v) => handleChangeCpuThreads(v, false)}
                  />
                  <div className="text-[10.5px] text-white/50 leading-snug">
                    Applies to Python NCNN CPU inference (JaNai AI &amp; Real-ESRGAN/Upscayl) and Real-CUGAN CLI `-j` threads.
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--lg-within,rgba(255,255,255,0.04))] border border-white/10 p-3 space-y-1.5 text-[11.5px]">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-white/55 mb-1">
                  CPU Compute Support by Model Engine
                </div>
                {[
                  { name: "JaNai AI (All 22 Models)", supported: true },
                  { name: "Real-ESRGAN / Upscayl & Packs", supported: true },
                  { name: "Real-CUGAN (Upscaler & Denoiser)", supported: true },
                  { name: "Waifu2x 2025", supported: false },
                  { name: "SRMD", supported: false },
                ].map((row) => (
                  <div
                    key={row.name}
                    className={`flex items-center justify-between gap-2 py-0.5 ${
                      row.supported ? "text-white/90" : "opacity-50 text-white/60"
                    }`}
                  >
                    <span className="font-medium">{row.name}</span>
                    <span
                      className={`text-[10.5px] font-bold ${
                        row.supported ? "text-emerald-300" : "text-rose-300"
                      }`}
                    >
                      {row.supported ? "CPU Supported" : "CPU compute not supported"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-[12px]">
            {Object.entries(bootstrap?.tools || {}).map(([name, ok]) => (
              <div
                key={name}
                className="rounded-xl bg-[var(--lg-within,rgba(255,255,255,0.05))] border border-white/10 px-3 py-2 flex items-center justify-between"
              >
                <span className="font-bold uppercase text-white/90">{name}</span>
                {ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400" />
                )}
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}

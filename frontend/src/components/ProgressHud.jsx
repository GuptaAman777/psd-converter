import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue } from "framer-motion";
import {
  CheckCircle2,
  AlertTriangle,
  X,
  FolderOpen,
  SplitSquareHorizontal,
  GripHorizontal,
  LocateFixed,
} from "lucide-react";
import { Glass, Button, Progress, Spinner } from "./GlassPrimitives";

function formatBytesMB(bytes) {
  if (!bytes) return "0.00 MB";
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function HudContainer({ liquidGlass, children }) {
  return liquidGlass ? (
    <Glass variant="regular" className="p-4 sm:p-4.5" style={{ borderRadius: 24 }}>
      {children}
    </Glass>
  ) : (
    <div className="opaque-hud rounded-3xl p-4 sm:p-4.5">{children}</div>
  );
}

export default function ProgressHud({
  activeJob,
  completion,
  errorAlert,
  liquidGlass = true,
  onCancel,
  onOpenFolder,
  onCompare,
  onDismissComplete,
  onDismissError,
}) {
  const constraintsRef = useRef(null);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const [isMoved, setIsMoved] = useState(false);

  useEffect(() => {
    if (!activeJob && !completion) {
      dragX.set(0);
      dragY.set(0);
      setIsMoved(false);
    }
  }, [activeJob, completion, dragX, dragY]);

  const recenterHud = () => {
    animate(dragX, 0, { type: "spring", stiffness: 420, damping: 32 });
    animate(dragY, 0, { type: "spring", stiffness: 420, damping: 32 });
    setIsMoved(false);
  };

  const handleDragEnd = () => {
    const moved = Math.abs(dragX.get()) > 6 || Math.abs(dragY.get()) > 6;
    setIsMoved(moved);
  };

  return (
    <>
      <div
        ref={constraintsRef}
        className="fixed inset-2 sm:inset-4 z-40 pointer-events-none flex items-center justify-center"
      >
        <AnimatePresence mode="wait">
          {activeJob && (
            <motion.div
              key="active-job-hud"
              data-testid="progress-hud"
              data-glisse-refraction={liquidGlass ? "on" : "off"}
              drag
              dragConstraints={constraintsRef}
              dragElastic={0.08}
              dragMomentum={false}
              style={{ x: dragX, y: dragY }}
              onDragEnd={handleDragEnd}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              className="pointer-events-auto w-full max-w-[min(92vw,32rem)] cursor-grab active:cursor-grabbing touch-none select-none"
            >
              <HudContainer liquidGlass={liquidGlass}>
                <div
                  onDoubleClick={recenterHud}
                  title="Drag to move • Double-click to recenter"
                  className="flex items-center justify-center relative -mt-1 mb-2.5"
                >
                  <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.06] text-white/50">
                    <GripHorizontal className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-medium tracking-wide uppercase">Move</span>
                  </div>
                  {isMoved && (
                    <Button
                      size="sm"
                      icon={<LocateFixed />}
                      aria-label="Recenter HUD"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={recenterHud}
                      style={{ position: "absolute", right: 0 }}
                    />
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 mb-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Spinner size="sm" aria-label="Processing" />
                    <span className="text-[13px] font-bold text-white capitalize truncate">
                      Processing {activeJob.workspace}...
                    </span>
                  </div>
                  <span className="text-[13px] font-bold text-[var(--accent-hover)] tabular-nums shrink-0">
                    {activeJob.percent || 0}%
                  </span>
                </div>

                {liquidGlass ? (
                  <div className="mb-3 pt-0.5">
                    <Progress aria-label="Job progress" value={activeJob.percent || 0} max={100} />
                  </div>
                ) : (
                  <div className="relative h-2.5 rounded-full overflow-hidden mb-2.5 bg-white/15">
                    <motion.div
                      className="h-full rounded-full"
                      animate={{ width: `${Math.max(4, activeJob.percent || 0)}%` }}
                      transition={{ ease: "easeOut", duration: 0.25 }}
                      style={{ background: "var(--accent)" }}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 text-[11px] text-white/65">
                  <div className="truncate">
                    {activeJob.eta || "Running..."} {activeJob.speed ? `• ${activeJob.speed}` : ""}
                  </div>
                  <Button
                    size="sm"
                    destructive
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => onCancel(activeJob.job_id)}
                  >
                    Cancel
                  </Button>
                </div>
              </HudContainer>
            </motion.div>
          )}

          {!activeJob && completion && (
            <motion.div
              key="completion-hud"
              data-testid="completion-hud"
              data-glisse-refraction={liquidGlass ? "on" : "off"}
              drag
              dragConstraints={constraintsRef}
              dragElastic={0.08}
              dragMomentum={false}
              style={{ x: dragX, y: dragY }}
              onDragEnd={handleDragEnd}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              className="pointer-events-auto w-full max-w-[min(92vw,36rem)] cursor-grab active:cursor-grabbing touch-none select-none"
            >
              <HudContainer liquidGlass={liquidGlass}>
                <div
                  onDoubleClick={recenterHud}
                  title="Drag to move • Double-click to recenter"
                  className="flex items-center justify-center relative -mt-1 mb-2.5"
                >
                  <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-white/45">
                    <GripHorizontal className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-medium tracking-wide uppercase">Move</span>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-bold text-white capitalize">
                        {completion.workspace} Completed
                      </div>
                      <div className="text-[12px] text-white/70 mt-0.5 break-words">
                        {completion.success_count} succeeded
                        {completion.failure_count > 0 ? `, ${completion.failure_count} failed` : ""}
                        {completion.skipped_count > 0 ? `, ${completion.skipped_count} skipped` : ""}
                        {completion.input_size > 0
                          ? `  •  ${formatBytesMB(completion.input_size)} → ${formatBytesMB(completion.output_size)}`
                          : ""}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isMoved && (
                      <Button
                        size="sm"
                        icon={<LocateFixed />}
                        aria-label="Recenter HUD"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={recenterHud}
                      />
                    )}
                    <Button
                      size="sm"
                      icon={<X />}
                      aria-label="Dismiss completion"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={onDismissComplete}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 mt-3.5">
                  {completion.pairs && completion.pairs.length > 0 && (
                    <Button
                      size="sm"
                      icon={<SplitSquareHorizontal />}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => onCompare(completion.pairs, completion)}
                    >
                      Compare Before / After
                    </Button>
                  )}
                  {completion.output_dir && (
                    <Button
                      size="sm"
                      variant="filled"
                      icon={<FolderOpen />}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => onOpenFolder(completion.output_dir)}
                    >
                      Open Output Folder
                    </Button>
                  )}
                </div>
              </HudContainer>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Error Warning */}
      <AnimatePresence>
        {errorAlert && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[min(92vw,28rem)]"
          >
            <Glass variant="regular" tint="#ff3b30" className="p-4" style={{ borderRadius: 20 }}>
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-white">Processing Warning</div>
                  <div className="text-[11.5px] text-white/75 mt-1 break-words">{errorAlert}</div>
                </div>
                <Button
                  size="sm"
                  icon={<X />}
                  aria-label="Dismiss error"
                  onClick={onDismissError}
                />
              </div>
            </Glass>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

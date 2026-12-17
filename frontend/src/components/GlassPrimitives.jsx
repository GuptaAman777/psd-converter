import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronsUpDown, Check } from "lucide-react";
import {
  Glass as GlisseGlass,
  Switch,
  Button as GlisseButton,
  Slider,
  Input,
  SearchField,
  SegmentedControl as GlisseSegmentedControl,
  Checkbox,
  Dialog as GlisseDialog,
  Modal as GlisseModal,
  Progress,
  Spinner,
  ScrollArea,
  Toolbar,
  ToolbarTitle,
} from "glisse";
import { subscribeOptics } from "./LiquidBackdrop";

function useOpticsSync() {
  const [, setTick] = useState(0);
  useEffect(() => subscribeOptics(() => setTick((t) => (t + 1) & 0xffff)), []);
}

const Glass = React.forwardRef(function StudioGlass(props, ref) {
  useOpticsSync();
  return <GlisseGlass ref={ref} {...props} />;
});

const Button = React.forwardRef(function StudioButton(props, ref) {
  useOpticsSync();
  return <GlisseButton ref={ref} {...props} />;
});

const SegmentedControl = React.forwardRef(function StudioSegmentedControl(props, ref) {
  useOpticsSync();
  return <GlisseSegmentedControl ref={ref} {...props} />;
});

const Dialog = React.forwardRef(function StudioDialog(props, ref) {
  useOpticsSync();
  return <GlisseDialog ref={ref} {...props} />;
});

const Modal = React.forwardRef(function StudioModal(props, ref) {
  useOpticsSync();
  return <GlisseModal ref={ref} {...props} />;
});

/**
 * Top-level workspace sidebar / pane structural container.
 * Uses a whisper-light hairline shell so child GlassCards float directly over
 * LiquidBackdrop with genuine Glisse refraction and zero nested Glass stacking.
 */
export function GlassPanel({ children, className = "", style = {}, ...props }) {
  return (
    <div
      className={`rounded-2xl sm:rounded-3xl border border-white/[0.07] bg-white/[0.015] ${className}`}
      style={style}
      {...props}
    >
      {children}
    </div>
  );
}

/** Genuine Glisse Liquid Glass section card inside a workspace panel. */
export function GlassCard({ title, badge, children, className = "", style = {}, rightHeader = null }) {
  return (
    <Glass
      variant="regular"
      className={`p-3 sm:p-4 ${className}`}
      style={{ borderRadius: 20, "--lg-blur": "var(--it-glass-blur, 8px)", ...style }}
    >
      {(title || rightHeader) && (
        <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
          <div className="flex items-center gap-2 min-w-0">
            {title && (
              <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--accent-hover)] truncate">
                {title}
              </span>
            )}
            {badge && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-white/75 border border-white/10 shrink-0">
                {badge}
              </span>
            )}
          </div>
          {rightHeader}
        </div>
      )}
      <div className="space-y-2.5">{children}</div>
    </Glass>
  );
}

/** Collapsible genuine Glisse Liquid Glass card inside a workspace panel. */
export function CollapsibleGlassCard({ title, badge, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Glass
      variant="regular"
      className="px-3 py-2.5 sm:px-4 sm:py-3"
      style={{ borderRadius: 20, "--lg-blur": "var(--it-glass-blur, 8px)" }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 text-left cursor-pointer py-0.5"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--accent-hover)] truncate">
            {title}
          </span>
          {badge && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-white/70 shrink-0">
              {badge}
            </span>
          )}
        </div>
        <motion.div
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="text-white/60 shrink-0"
        >
          <ChevronDown className="w-4 h-4" />
        </motion.div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-2.5 sm:pt-3 space-y-2.5 border-t border-white/10 mt-2.5">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Glass>
  );
}

export function SettingRow({ label, hint, children }) {
  return (
    <div className="flex flex-col min-[390px]:flex-row min-[390px]:items-center justify-between gap-1.5 min-[390px]:gap-2.5">
      <div className="min-[390px]:w-[96px] sm:w-[102px] shrink-0">
        <div className="text-[12px] font-medium text-white/88 leading-tight">{label}</div>
        {hint && <div className="text-[10px] text-white/45 leading-tight mt-0.5">{hint}</div>}
      </div>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

export function GlassSwitch({ checked, onChange, label, sublabel, disabled = false }) {
  return (
    <label
      className={`flex items-center justify-between gap-2.5 sm:gap-3 cursor-pointer py-0.5 ${disabled ? "opacity-45 cursor-not-allowed" : ""
        }`}
    >
      <div className="min-w-0">
        <div className="text-[12px] font-medium text-white/90 leading-snug">{label}</div>
        {sublabel && <div className="text-[10.5px] text-white/50 leading-tight mt-0.5">{sublabel}</div>}
      </div>
      <Switch
        checked={Boolean(checked)}
        onCheckedChange={(val) => !disabled && onChange(val)}
        disabled={disabled}
        aria-label={label || "Toggle option"}
      />
    </label>
  );
}

export function GlassSlider({ value, min = 0, max = 100, step = 1, disabled = false, onChange, label = "Value", className = "" }) {
  return (
    <Slider
      aria-label={label}
      value={Number(value)}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onValueChange={(nextVal) => onChange && onChange(nextVal)}
      className={`flex-1 min-w-0 ${className}`}
    />
  );
}

export const Select = React.forwardRef(function Select(
  {
    items = [],
    value,
    defaultValue,
    onValueChange,
    size = "sm",
    disabled = false,
    className = "",
    style = {},
    "aria-label": ariaLabel,
    ...props
  },
  forwardedRef
) {
  const [open, setOpen] = useState(false);
  const [internalVal, setInternalVal] = useState(defaultValue ?? items.find((i) => !i.disabled)?.value ?? "");
  const [coords, setCoords] = useState(null);
  const [highlightIdx, setHighlightIdx] = useState(-1);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const optionRefs = useRef({});

  const currentVal = value !== undefined ? String(value) : String(internalVal ?? "");

  const selectableIndices = useMemo(() => {
    const indices = [];
    items.forEach((it, i) => {
      if (!it.disabled && !it.isHeader) indices.push(i);
    });
    return indices;
  }, [items]);

  const selectedItem = useMemo(
    () => items.find((it) => String(it.value) === currentVal) || items.find((it) => !it.disabled && !it.isHeader),
    [items, currentVal]
  );

  const setCombinedRef = useCallback(
    (node) => {
      triggerRef.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef]
  );

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const menuWidth = Math.min(Math.max(rect.width, 196), Math.min(vw - 16, 360));
    const left = Math.max(8, Math.min(rect.left, vw - menuWidth - 8));
    const roomBelow = vh - rect.bottom - 10;
    const roomAbove = rect.top - 10;
    const openUp = roomBelow < 180 && roomAbove > roomBelow;
    const maxHeight = Math.max(120, Math.min(280, (openUp ? roomAbove : roomBelow) - 8));
    setCoords({
      left,
      width: menuWidth,
      top: openUp ? undefined : rect.bottom + 6,
      bottom: openUp ? vh - rect.top + 6 : undefined,
      maxHeight,
      openUp,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const selIdx = items.findIndex((it) => String(it.value) === currentVal && !it.disabled && !it.isHeader);
    setHighlightIdx(selIdx >= 0 ? selIdx : selectableIndices[0] ?? -1);
  }, [open, updatePosition, items, currentVal, selectableIndices]);

  useEffect(() => {
    if (!open) return;
    const selNode = optionRefs.current[currentVal];
    if (selNode && selNode.scrollIntoView) {
      selNode.scrollIntoView({ block: "nearest" });
    }
  }, [open, coords, currentVal]);

  const selectStateRef = useRef({ highlightIdx, selectableIndices, items, value, onValueChange });
  selectStateRef.current = { highlightIdx, selectableIndices, items, value, onValueChange };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onScrollOrResize = (e) => {
      if (e?.target && menuRef.current?.contains(e.target)) return;
      updatePosition();
    };
    const onKeyDown = (e) => {
      const cur = selectStateRef.current;
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!cur.selectableIndices.length) return;
        const pos = cur.selectableIndices.indexOf(cur.highlightIdx);
        const next = cur.selectableIndices[(pos + 1) % cur.selectableIndices.length];
        setHighlightIdx(next);
        optionRefs.current[String(cur.items[next]?.value)]?.scrollIntoView({ block: "nearest" });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!cur.selectableIndices.length) return;
        const pos = cur.selectableIndices.indexOf(cur.highlightIdx);
        const next = cur.selectableIndices[(pos - 1 + cur.selectableIndices.length) % cur.selectableIndices.length];
        setHighlightIdx(next);
        optionRefs.current[String(cur.items[next]?.value)]?.scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter" || e.key === " ") {
        const hitItem = cur.items[cur.highlightIdx];
        if (cur.highlightIdx >= 0 && hitItem && !hitItem.disabled && !hitItem.isHeader) {
          e.preventDefault();
          const chosen = String(hitItem.value);
          if (cur.value === undefined) setInternalVal(chosen);
          cur.onValueChange?.(chosen);
          setOpen(false);
          triggerRef.current?.focus();
        }
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open, updatePosition]);

  const choose = (nextVal) => {
    const str = String(nextVal);
    if (value === undefined) setInternalVal(str);
    onValueChange?.(str);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const portalHost = triggerRef.current?.closest("dialog") || document.body;

  return (
    <>
      <Button
        ref={setCombinedRef}
        variant="glass"
        size={size}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`max-w-full min-w-0 ${className}`}
        style={{
          justifyContent: "space-between",
          fontWeight: 400,
          ...style,
        }}
        {...props}
      >
        <span className="flex items-center justify-between gap-2 w-full min-w-0">
          <span className="truncate text-left">{selectedItem?.label ?? currentVal}</span>
          <ChevronsUpDown className="w-3.5 h-3.5 shrink-0 opacity-65" aria-hidden="true" />
        </span>
      </Button>

      {open &&
        coords &&
        createPortal(
          <motion.div
            ref={menuRef}
            data-glisse-refraction="off"
            initial={{ opacity: 0, scale: 0.96, y: coords.openUp ? 4 : -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: "fixed",
              left: coords.left,
              top: coords.top,
              bottom: coords.bottom,
              width: coords.width,
              zIndex: 90,
              boxShadow: "0 20px 52px rgba(0, 0, 0, 0.58)",
              borderRadius: 18,
            }}
          >
              <Glass
                variant="regular"
                style={{
                  borderRadius: 18,
                  "--lg-blur": "var(--it-menu-blur, 9px)",
                  "--lg-glass": "var(--it-menu-bg, color-mix(in srgb, var(--bg-deep, #090e1c) 58%, transparent))",
                  "--lg-rim-shine": "var(--it-menu-rim, 0.42)",
                }}
              >
                <div
                  role="listbox"
                  aria-label={ariaLabel}
                  style={{ maxHeight: coords.maxHeight }}
                  className="overflow-y-auto overscroll-contain p-1.5 space-y-0.5"
                >
                  {items.map((item, idx) => {
                    const strVal = String(item.value);
                    const isHdr = item.isHeader || (item.disabled && strVal.startsWith("__hdr_"));
                    if (isHdr) {
                      return (
                        <div
                          key={strVal}
                          className="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-hover)] select-none"
                        >
                          {String(item.label).replace(/^—\s*|\s*—$/g, "")}
                        </div>
                      );
                    }
                    const isSelected = strVal === currentVal;
                    const isHighlighted = idx === highlightIdx;
                    return (
                      <button
                        key={strVal}
                        ref={(node) => {
                          if (node) optionRefs.current[strVal] = node;
                          else delete optionRefs.current[strVal];
                        }}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        disabled={item.disabled}
                        onPointerEnter={() => !item.disabled && setHighlightIdx(idx)}
                        onClick={() => !item.disabled && choose(item.value)}
                        className={`w-full rounded-xl px-2.5 py-1.5 text-[12.5px] flex items-center justify-between gap-2.5 text-left transition-colors ${item.disabled
                            ? "opacity-40 cursor-not-allowed text-white/60"
                            : isSelected
                              ? "bg-[var(--accent)]/25 text-white font-semibold cursor-pointer"
                              : isHighlighted
                                ? "bg-white/12 text-white cursor-pointer"
                                : "text-white/88 hover:bg-white/12 cursor-pointer"
                          }`}
                      >
                        <span className="truncate">{item.label}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[var(--accent-hover)] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </Glass>
          </motion.div>,
          portalHost
        )}
    </>
  );
});

export function GlassSelect({
  value,
  onValueChange,
  items = [],
  groups = null,
  size = "sm",
  label = "Select option",
  className = "",
  ...props
}) {
  const flatItems = useMemo(() => {
    if (!groups) return items;
    const out = [];
    groups.forEach((grp, idx) => {
      if (grp.label) {
        out.push({ value: `__hdr_${idx}`, label: grp.label, disabled: true, isHeader: true });
      }
      (grp.options || []).forEach((opt) => {
        out.push({ value: opt.value, label: opt.label, disabled: Boolean(opt.disabled) });
      });
    });
    return out;
  }, [items, groups]);

  return (
    <Select
      aria-label={label}
      size={size}
      items={flatItems}
      value={String(value ?? "")}
      onValueChange={onValueChange}
      className={`w-full ${className}`}
      {...props}
    />
  );
}

export function GlassInput({ value, onValueChange, label = "Text field", size = "sm", className = "", ...props }) {
  return (
    <Input
      aria-label={label}
      size={size}
      value={String(value ?? "")}
      onValueChange={onValueChange}
      className={`w-full ${className}`}
      {...props}
    />
  );
}

export {
  Glass,
  Button,
  Switch,
  Slider,
  Input,
  SearchField,
  SegmentedControl,
  Checkbox,
  Dialog,
  Modal,
  Progress,
  Spinner,
  ScrollArea,
  Toolbar,
  ToolbarTitle,
};

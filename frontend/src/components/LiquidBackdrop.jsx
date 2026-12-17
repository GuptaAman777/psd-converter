import React, { useEffect, useMemo, useState } from "react";

export const LIQUID_THEMES = {
  "Blue (Default)": {
    accent: "#0a84ff",
    accentHover: "#3ea0ff",
    accentSoft: "rgba(10, 132, 255, 0.22)",
    accentGlow: "rgba(10, 132, 255, 0.44)",
    bgDeep: "#060a14",
    orb1: "rgba(10, 132, 255, 0.48)",
    orb2: "rgba(94, 92, 230, 0.38)",
    orb3: "rgba(56, 189, 248, 0.26)",
  },
  "Red (Crimson)": {
    accent: "#ff375f",
    accentHover: "#ff5c7c",
    accentSoft: "rgba(255, 55, 95, 0.22)",
    accentGlow: "rgba(255, 55, 95, 0.44)",
    bgDeep: "#10060a",
    orb1: "rgba(255, 55, 95, 0.46)",
    orb2: "rgba(191, 90, 242, 0.34)",
    orb3: "rgba(255, 100, 130, 0.22)",
  },
  "Black (OLED Dark)": {
    accent: "#27272e",
    accentHover: "#d4d4d8",
    accentSoft: "rgba(255, 255, 255, 0.10)",
    accentGlow: "rgba(255, 255, 255, 0.18)",
    heroStart: "#32323c",
    heroEnd: "#16161b",
    bgDeep: "#000000",
    orb1: "rgba(255, 255, 255, 0.032)",
    orb2: "rgba(210, 210, 220, 0.02)",
    orb3: "rgba(150, 150, 165, 0.016)",
    vignetteBg:
      "radial-gradient(circle at 50% 0%, rgba(255,255,255,0.014), transparent 52%), linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.95) 100%)",
    dockBg: "linear-gradient(155deg, rgba(9, 9, 11, 0.90), rgba(0, 0, 0, 0.96))",
    panelBg: "linear-gradient(165deg, rgba(6, 6, 8, 0.90), rgba(0, 0, 0, 0.96))",
    cardBg: "linear-gradient(160deg, rgba(255, 255, 255, 0.022), rgba(0, 0, 0, 0.80))",
    pillBg: "rgba(255, 255, 255, 0.035)",
    inputBg: "rgba(0, 0, 0, 0.88)",
    inputFocusBg: "rgba(4, 4, 6, 0.96)",
    selectOptionBg: "#050507",
    glassBorder: "rgba(255, 255, 255, 0.10)",
    glassSpecular: "rgba(255, 255, 255, 0.14)",
  },
  "Purple (Cyberpunk)": {
    accent: "#bf5af2",
    accentHover: "#d47fff",
    accentSoft: "rgba(191, 90, 242, 0.22)",
    accentGlow: "rgba(191, 90, 242, 0.46)",
    bgDeep: "#0a0614",
    orb1: "rgba(191, 90, 242, 0.48)",
    orb2: "rgba(10, 132, 255, 0.36)",
    orb3: "rgba(255, 55, 95, 0.24)",
  },
  "Green (Emerald)": {
    accent: "#30d158",
    accentHover: "#52e378",
    accentSoft: "rgba(48, 209, 88, 0.22)",
    accentGlow: "rgba(48, 209, 88, 0.42)",
    bgDeep: "#050f0a",
    orb1: "rgba(48, 209, 88, 0.44)",
    orb2: "rgba(100, 210, 255, 0.32)",
    orb3: "rgba(48, 176, 199, 0.22)",
  },
  "Amber (Sunset)": {
    accent: "#ff9f0a",
    accentHover: "#ffb340",
    accentSoft: "rgba(255, 159, 10, 0.22)",
    accentGlow: "rgba(255, 159, 10, 0.42)",
    bgDeep: "#120b05",
    orb1: "rgba(255, 159, 10, 0.44)",
    orb2: "rgba(255, 69, 58, 0.32)",
    orb3: "rgba(255, 214, 10, 0.22)",
  },
};

const DEFAULT_SURFACES = {
  vignetteBg:
    "radial-gradient(circle at 50% 0%, rgba(255,255,255,0.045), transparent 55%), linear-gradient(180deg, rgba(6,8,16,0.08) 0%, rgba(4,6,12,0.38) 100%)",
  dockBg: "linear-gradient(155deg, rgba(34, 41, 64, 0.66), rgba(14, 18, 30, 0.56))",
  panelBg: "linear-gradient(165deg, rgba(28, 34, 54, 0.62), rgba(14, 17, 29, 0.52))",
  cardBg: "linear-gradient(160deg, rgba(255, 255, 255, 0.068), rgba(255, 255, 255, 0.024))",
  pillBg: "rgba(255, 255, 255, 0.065)",
  inputBg: "rgba(8, 11, 20, 0.52)",
  inputFocusBg: "rgba(10, 14, 26, 0.72)",
  selectOptionBg: "#121728",
  glassBorder: "rgba(255, 255, 255, 0.13)",
  glassSpecular: "rgba(255, 255, 255, 0.24)",
};

export const APPEARANCE_DEFAULTS = {
  ui_liquid_glass: false,
  ui_appearance_advanced: false,
  progress_liquid_glass: true,
  ui_custom_color: "#38bdf8",
  ui_glass_blur: 8,
  ui_menu_blur: 9,
  ui_glass_bend: 3.8,
  ui_glass_dispersion: 1.4,
  ui_rim_shine: 0.56,
  ui_corner_shape: "round",
};

function clampNum(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export function normalizeHexColor(hex, fallback = "#38bdf8") {
  if (typeof hex !== "string") return fallback;
  const raw = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    const [, a, b, c] = raw;
    return `#${a}${a}${b}${b}${c}${c}`.toLowerCase();
  }
  return fallback;
}

function hexToRgb(hex) {
  const clean = normalizeHexColor(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return {
    h: Math.round(h * 60),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToRgb(h, s, l) {
  const hn = ((h % 360) + 360) % 360;
  const sn = clampNum(s, 0, 100) / 100;
  const ln = clampNum(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 60) [rp, gp, bp] = [c, x, 0];
  else if (hn < 120) [rp, gp, bp] = [x, c, 0];
  else if (hn < 180) [rp, gp, bp] = [0, c, x];
  else if (hn < 240) [rp, gp, bp] = [0, x, c];
  else if (hn < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

function hslToHex(h, s, l) {
  const { r, g, b } = hslToRgb(h, s, l);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function hslToRgba(h, s, l, a) {
  const { r, g, b } = hslToRgb(h, s, l);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function buildCustomThemePalette(baseHex) {
  const hex = normalizeHexColor(baseHex);
  const { r, g, b } = hexToRgb(hex);
  const { h, s, l } = rgbToHsl(r, g, b);
  const effectiveL = clampNum(l, 38, 72);
  const effectiveS = s < 8 ? 0 : clampNum(s, 36, 96);

  const accent = hslToHex(h, effectiveS, effectiveL);
  const ar = hexToRgb(accent);
  const accentHover = hslToHex(h, clampNum(effectiveS + 4, 0, 100), clampNum(effectiveL + 14, 52, 86));
  const heroStart = accentHover;
  const heroEnd = hslToHex(h, effectiveS, clampNum(effectiveL - 8, 28, 66));

  const bgSat = s < 8 ? 4 : clampNum(Math.round(effectiveS * 0.55), 14, 48);
  const surfSat = s < 8 ? 5 : clampNum(Math.round(effectiveS * 0.42), 12, 38);

  const bgDeep = hslToHex(h, bgSat, 5);
  const surfaceShade = hslToHex(h, surfSat, 11);
  const withinShade = hslToHex(h, surfSat, 16);
  const withinActiveShade = hslToHex(h, surfSat, 21);
  const fieldShade = hslToHex(h, surfSat, 15);
  const clearShade = hslToHex(h, surfSat, 14);
  const clearActiveShade = hslToHex(h, surfSat, 20);
  const sidebarShade = hslToHex(h, surfSat, 9);
  const menuShade = hslToHex(h, surfSat, 12);
  const glassTintRgb = hslToRgb(h, surfSat, 16);

  return {
    accent,
    accentHover,
    heroStart,
    heroEnd,
    accentSoft: `rgba(${ar.r}, ${ar.g}, ${ar.b}, 0.22)`,
    accentGlow: `rgba(${ar.r}, ${ar.g}, ${ar.b}, 0.44)`,
    bgDeep,
    surfaceShade,
    withinShade,
    withinActiveShade,
    fieldShade,
    clearShade,
    clearActiveShade,
    sidebarShade,
    menuShade,
    glassTint: `rgb(${glassTintRgb.r} ${glassTintRgb.g} ${glassTintRgb.b} / 0.36)`,
    selectOptionBg: menuShade,
    orb1: `rgba(${ar.r}, ${ar.g}, ${ar.b}, 0.46)`,
    orb2: hslToRgba(h + 36, clampNum(effectiveS, 38, 90), clampNum(effectiveL, 42, 64), 0.34),
    orb3: hslToRgba(h + 322, clampNum(effectiveS, 34, 86), clampNum(effectiveL + 8, 45, 70), 0.22),
  };
}

let _lastAppliedVars = Object.create(null);
let _lastOpticsKey = "";
let _opticsRaf = 0;
let _themeTimer = 0;
let _themeLastRun = 0;
let _pendingArgs = null;

const _opticsListeners = new Set();
const _paletteListeners = new Set();

let _currentBackdropPal = {
  bgDeep: LIQUID_THEMES["Blue (Default)"].bgDeep,
  orb1: LIQUID_THEMES["Blue (Default)"].orb1,
  orb2: LIQUID_THEMES["Blue (Default)"].orb2,
  orb3: LIQUID_THEMES["Blue (Default)"].orb3,
  accent: LIQUID_THEMES["Blue (Default)"].accent,
  accentHover: LIQUID_THEMES["Blue (Default)"].accentHover,
  accentSoft: LIQUID_THEMES["Blue (Default)"].accentSoft,
  heroStart: LIQUID_THEMES["Blue (Default)"].heroStart,
  heroEnd: LIQUID_THEMES["Blue (Default)"].heroEnd,
};

export function subscribeOptics(fn) {
  _opticsListeners.add(fn);
  return () => _opticsListeners.delete(fn);
}

function scheduleNotifyOptics() {
  if (_opticsRaf) cancelAnimationFrame(_opticsRaf);
  _opticsRaf = requestAnimationFrame(() => {
    _opticsRaf = 0;
    _opticsListeners.forEach((fn) => fn());
  });
}

export function applyThemeCssVars(themeName, settings = {}) {
  if (_themeTimer) {
    clearTimeout(_themeTimer);
    _themeTimer = 0;
  }
  _pendingArgs = null;
  _themeLastRun = performance.now();
  const isCustom = themeName === "Custom";
  const customHex = settings?.ui_custom_color || APPEARANCE_DEFAULTS.ui_custom_color;
  const pal = isCustom
    ? buildCustomThemePalette(customHex)
    : LIQUID_THEMES[themeName] || LIQUID_THEMES["Blue (Default)"];
  const root = document.documentElement;
  const target = document.body || root;
  const isOled = themeName === "Black (OLED Dark)";

  const setAttrIfChanged = (name, val) => {
    if (root.getAttribute(name) !== val) root.setAttribute(name, val);
  };

  const glassBlur = Number.isFinite(Number(settings?.ui_glass_blur))
    ? Number(settings.ui_glass_blur)
    : APPEARANCE_DEFAULTS.ui_glass_blur;
  const menuBlur = Number.isFinite(Number(settings?.ui_menu_blur))
    ? Number(settings.ui_menu_blur)
    : APPEARANCE_DEFAULTS.ui_menu_blur;
  const glassBend = Number.isFinite(Number(settings?.ui_glass_bend))
    ? Number(settings.ui_glass_bend)
    : isOled
    ? 2.8
    : APPEARANCE_DEFAULTS.ui_glass_bend;
  const glassDispersion = Number.isFinite(Number(settings?.ui_glass_dispersion))
    ? Number(settings.ui_glass_dispersion)
    : isOled
    ? 0.7
    : APPEARANCE_DEFAULTS.ui_glass_dispersion;
  const rimShine = Number.isFinite(Number(settings?.ui_rim_shine))
    ? Number(settings.ui_rim_shine)
    : isOled
    ? 0.28
    : APPEARANCE_DEFAULTS.ui_rim_shine;
  const liquidGlass = settings?.ui_liquid_glass === true;
  const cornerShape = settings?.ui_corner_shape === "squircle" ? "squircle" : "round";

  // Keep attributes on :root updated only on actual state flips so Glisse's
  // MutationObserver on document.documentElement does not churn on color drags.
  setAttrIfChanged("data-theme", "dark");
  setAttrIfChanged("data-liquid-glass", liquidGlass ? "on" : "off");
  setAttrIfChanged("data-glisse-refraction", liquidGlass ? "on" : "off");

  const vars = {
    "--accent": pal.accent,
    "--accent-hover": pal.accentHover,
    "--accent-soft": pal.accentSoft,
    "--accent-glow": pal.accentGlow,
    "--hero-start": pal.heroStart || pal.accentHover,
    "--hero-end": pal.heroEnd || pal.accent,
    "--bg-deep": pal.bgDeep,
    "--orb-1": pal.orb1,
    "--orb-2": pal.orb2,
    "--orb-3": pal.orb3,
    "--vignette-bg": pal.vignetteBg || DEFAULT_SURFACES.vignetteBg,
    "--dock-bg": pal.dockBg || DEFAULT_SURFACES.dockBg,
    "--panel-bg": pal.panelBg || DEFAULT_SURFACES.panelBg,
    "--card-bg": pal.cardBg || DEFAULT_SURFACES.cardBg,
    "--pill-bg": pal.pillBg || DEFAULT_SURFACES.pillBg,
    "--input-bg": pal.inputBg || DEFAULT_SURFACES.inputBg,
    "--input-focus-bg": pal.inputFocusBg || DEFAULT_SURFACES.inputFocusBg,
    "--select-option-bg": pal.selectOptionBg || DEFAULT_SURFACES.selectOptionBg,
    "--glass-border": pal.glassBorder || DEFAULT_SURFACES.glassBorder,
    "--glass-specular": pal.glassSpecular || DEFAULT_SURFACES.glassSpecular,
    "--lg-fill": isOled ? "#52525b" : pal.accent,
    "--lg-on": isOled ? "#30d158" : pal.accent,
    "--lg-corner-shape": cornerShape,
  };

  if (liquidGlass) {
    vars["--lg-glass"] = isOled
      ? "rgb(12 12 16 / 0.56)"
      : isCustom
      ? pal.glassTint
      : "rgb(22 30 50 / 0.28)";
    vars["--lg-surface"] = isOled
      ? "rgb(10 10 13 / 0.78)"
      : isCustom
      ? `color-mix(in srgb, ${pal.surfaceShade} 78%, transparent)`
      : "color-mix(in srgb, var(--bg-deep) 56%, rgb(22 30 52 / 0.72))";
    vars["--it-menu-bg"] = "color-mix(in srgb, var(--bg-deep, #090e1c) 36%, transparent)";
    vars["--it-menu-rim"] = String(rimShine);
    vars["--lg-segment-thumb"] = "rgb(255 255 255 / 0.15)";
    vars["--it-glass-blur"] = `${glassBlur}px`;
    vars["--it-menu-blur"] = `${menuBlur}px`;
    vars["--lg-glass-bend"] = String(glassBend);
    vars["--lg-glass-dispersion"] = String(glassDispersion);
    vars["--lg-rim-shine"] = String(rimShine);
    vars["--lg-field-shine"] = String(rimShine);
    for (const k of [
      "--lg-within",
      "--lg-within-active",
      "--lg-glass-clear",
      "--lg-glass-clear-active",
      "--lg-sidebar-glass",
      "--lg-glass-active",
      "--lg-dialog-action",
      "--lg-dialog-action-active",
      "--lg-edge",
      "--lg-field-glass",
      "--lg-field-glass-active",
      "--lg-field-outline",
      "--lg-field-shade",
      "--lg-field-saturate",
      "--lg-field-gain",
      "--lg-saturate",
      "--lg-gain",
    ]) {
      vars[k] = null;
    }
  } else {
    vars["--lg-glass"] = isOled
      ? "rgb(14 14 17)"
      : isCustom
      ? pal.surfaceShade
      : "color-mix(in srgb, var(--bg-deep) 78%, #1d263b 22%)";
    vars["--lg-within"] = isOled
      ? "rgb(23 23 28)"
      : isCustom
      ? pal.withinShade
      : "color-mix(in srgb, var(--bg-deep) 66%, #29344f 34%)";
    vars["--lg-within-active"] = isOled
      ? "rgb(34 34 40)"
      : isCustom
      ? pal.withinActiveShade
      : "color-mix(in srgb, var(--bg-deep) 56%, #364466 44%)";
    vars["--lg-glass-clear"] = isOled
      ? "rgb(20 20 25)"
      : isCustom
      ? pal.clearShade
      : "color-mix(in srgb, var(--bg-deep) 72%, #242e47 28%)";
    vars["--lg-glass-clear-active"] = isOled
      ? "rgb(30 30 36)"
      : isCustom
      ? pal.clearActiveShade
      : "color-mix(in srgb, var(--bg-deep) 62%, #313e5e 38%)";
    vars["--lg-sidebar-glass"] = isOled
      ? "rgb(11 11 14)"
      : isCustom
      ? pal.sidebarShade
      : "color-mix(in srgb, var(--bg-deep) 84%, #171f31 16%)";
    vars["--lg-glass-active"] = isOled
      ? "rgb(28 28 34)"
      : isCustom
      ? pal.withinActiveShade
      : "color-mix(in srgb, var(--bg-deep) 64%, #2d3957 36%)";
    vars["--lg-surface"] = isOled
      ? "rgb(12 12 15)"
      : isCustom
      ? pal.surfaceShade
      : "color-mix(in srgb, var(--bg-deep) 82%, #1d263b 18%)";
    vars["--lg-dialog-action"] = isOled
      ? "rgb(28 28 34)"
      : isCustom
      ? pal.withinShade
      : "color-mix(in srgb, var(--bg-deep) 66%, #29344f 34%)";
    vars["--lg-dialog-action-active"] = isOled
      ? "rgb(38 38 45)"
      : isCustom
      ? pal.withinActiveShade
      : "color-mix(in srgb, var(--bg-deep) 56%, #364466 44%)";
    vars["--lg-edge"] = "rgb(255 255 255 / 0.11)";
    vars["--lg-field-glass"] = isOled
      ? "rgb(20 20 24)"
      : isCustom
      ? pal.fieldShade
      : "color-mix(in srgb, var(--bg-deep) 72%, #232d45 28%)";
    vars["--lg-field-glass-active"] = isOled
      ? "rgb(30 30 36)"
      : isCustom
      ? pal.withinActiveShade
      : "color-mix(in srgb, var(--bg-deep) 60%, #303d5e 40%)";
    vars["--lg-field-outline"] = "rgb(255 255 255 / 0.10)";
    vars["--lg-field-shade"] = "transparent";
    vars["--lg-field-shine"] = "0";
    vars["--lg-field-saturate"] = "1";
    vars["--lg-field-gain"] = "1";
    vars["--lg-saturate"] = "1";
    vars["--lg-gain"] = "1";
    vars["--lg-segment-thumb"] = "rgb(255 255 255 / 0.10)";
    vars["--it-menu-bg"] = isOled
      ? "rgb(16 16 20)"
      : isCustom
      ? pal.menuShade
      : "color-mix(in srgb, var(--bg-deep, #090e1c) 84%, #1e283f 16%)";
    vars["--it-menu-rim"] = "0";
    vars["--it-glass-blur"] = "0px";
    vars["--it-menu-blur"] = "0px";
    vars["--lg-glass-bend"] = "0";
    vars["--lg-glass-dispersion"] = "0";
    vars["--lg-rim-shine"] = "0";
  }

  let anyChanged = false;
  for (const [k, v] of Object.entries(vars)) {
    if (_lastAppliedVars[k] === v) continue;
    _lastAppliedVars[k] = v;
    anyChanged = true;
    if (v === null) target.style.removeProperty(k);
    else target.style.setProperty(k, v);
  }

  const nextPal = {
    bgDeep: pal.bgDeep,
    orb1: pal.orb1,
    orb2: pal.orb2,
    orb3: pal.orb3,
    accent: pal.accent,
    accentHover: pal.accentHover,
    accentSoft: pal.accentSoft,
    heroStart: pal.heroStart || pal.accentHover,
    heroEnd: pal.heroEnd || pal.accent,
    isOled,
  };
  if (
    nextPal.bgDeep !== _currentBackdropPal.bgDeep ||
    nextPal.orb1 !== _currentBackdropPal.orb1 ||
    nextPal.orb2 !== _currentBackdropPal.orb2 ||
    nextPal.orb3 !== _currentBackdropPal.orb3 ||
    nextPal.accent !== _currentBackdropPal.accent ||
    nextPal.isOled !== _currentBackdropPal.isOled
  ) {
    _currentBackdropPal = nextPal;
    _paletteListeners.forEach((fn) => fn(nextPal));
  }

  const opticsKey = `${liquidGlass}|${glassBlur}|${menuBlur}|${glassBend}|${glassDispersion}|${rimShine}|${cornerShape}`;
  if (opticsKey !== _lastOpticsKey && anyChanged) {
    _lastOpticsKey = opticsKey;
    scheduleNotifyOptics();
  } else {
    _lastOpticsKey = opticsKey;
  }
}

export function scheduleThemeCssVars(themeName, settings = {}) {
  const MIN_INTERVAL_MS = 85;
  _pendingArgs = [themeName, settings];
  const now = performance.now();
  const elapsed = now - _themeLastRun;
  if (elapsed >= MIN_INTERVAL_MS && !_themeTimer) {
    _themeLastRun = now;
    _pendingArgs = null;
    applyThemeCssVars(themeName, settings);
    return;
  }
  if (_themeTimer) return;
  _themeTimer = setTimeout(() => {
    _themeTimer = 0;
    _themeLastRun = performance.now();
    if (_pendingArgs) {
      const [t, s] = _pendingArgs;
      _pendingArgs = null;
      applyThemeCssVars(t, s);
    }
  }, Math.max(16, MIN_INTERVAL_MS - elapsed));
}

function svgStopAttrs(colorStr) {
  const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(
    String(colorStr || "").trim()
  );
  if (m) {
    const op = m[4] !== undefined ? m[4] : "1";
    return `stop-color='rgb(${m[1]},${m[2]},${m[3]})' stop-opacity='${op}'`;
  }
  return `stop-color='${colorStr}' stop-opacity='1'`;
}

function buildBackdropImgUrl(pal) {
  const vigTop = pal.isOled ? "stop-color='rgb(0,0,0)' stop-opacity='0.6'" : "stop-color='rgb(6,8,16)' stop-opacity='0.08'";
  const vigBot = pal.isOled ? "stop-color='rgb(0,0,0)' stop-opacity='0.95'" : "stop-color='rgb(4,6,12)' stop-opacity='0.38'";
  const topGlow = pal.isOled ? "0.014" : "0.045";
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1600' height='900' viewBox='0 0 1600 900' preserveAspectRatio='none'><defs><radialGradient id='g1' cx='12%' cy='10%' r='62%' gradientUnits='userSpaceOnUse' fx='192' fy='90'><stop offset='0%' ${svgStopAttrs(pal.orb1)}/><stop offset='68%' ${svgStopAttrs(pal.orb1).replace(/stop-opacity='[^']*'/, "stop-opacity='0'")}/></radialGradient><radialGradient id='g2' cx='88%' cy='85%' r='59%' gradientUnits='userSpaceOnUse' fx='1408' fy='765'><stop offset='0%' ${svgStopAttrs(pal.orb2)}/><stop offset='68%' ${svgStopAttrs(pal.orb2).replace(/stop-opacity='[^']*'/, "stop-opacity='0'")}/></radialGradient><radialGradient id='g3' cx='52%' cy='28%' r='49%' gradientUnits='userSpaceOnUse' fx='832' fy='252'><stop offset='0%' ${svgStopAttrs(pal.orb3)}/><stop offset='70%' ${svgStopAttrs(pal.orb3).replace(/stop-opacity='[^']*'/, "stop-opacity='0'")}/></radialGradient><radialGradient id='g4' cx='78%' cy='14%' r='42%' gradientUnits='userSpaceOnUse' fx='1248' fy='126'><stop offset='0%' ${svgStopAttrs(pal.accentSoft)}/><stop offset='65%' ${svgStopAttrs(pal.accentSoft).replace(/stop-opacity='[^']*'/, "stop-opacity='0'")}/></radialGradient><radialGradient id='gt' cx='50%' cy='0%' r='55%'><stop offset='0%' stop-color='rgb(255,255,255)' stop-opacity='${topGlow}'/><stop offset='100%' stop-color='rgb(255,255,255)' stop-opacity='0'/></radialGradient><linearGradient id='gv' x1='0%' y1='0%' x2='0%' y2='100%'><stop offset='0%' ${vigTop}/><stop offset='100%' ${vigBot}/></linearGradient></defs><rect width='1600' height='900' fill='${pal.bgDeep}'/><rect width='1600' height='900' fill='url(#g1)'/><rect width='1600' height='900' fill='url(#g2)'/><rect width='1600' height='900' fill='url(#g3)'/><rect width='1600' height='900' fill='url(#g4)'/><rect width='1600' height='900' fill='url(#gt)'/><rect width='1600' height='900' fill='url(#gv)'/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function LiquidBackdrop({ liquidGlass = false }) {
  const [pal, setPal] = useState(_currentBackdropPal);

  useEffect(() => {
    setPal(_currentBackdropPal);
    const onPal = (next) => setPal(next);
    _paletteListeners.add(onPal);
    return () => _paletteListeners.delete(onPal);
  }, []);

  const imgSrc = useMemo(() => (liquidGlass ? buildBackdropImgUrl(pal) : ""), [liquidGlass, pal]);

  if (liquidGlass) {
    return (
      <img
        data-glisse-backdrop=""
        src={imgSrc}
        alt=""
        aria-hidden="true"
        decoding="sync"
        draggable={false}
        className="fixed inset-0 z-0 w-full h-full object-fill pointer-events-none select-none"
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      style={{
        backgroundColor: pal.bgDeep,
        backgroundImage: [
          "radial-gradient(65% 60% at 12% 10%, var(--orb-1) 0%, transparent 68%)",
          "radial-gradient(60% 58% at 88% 85%, var(--orb-2) 0%, transparent 68%)",
          "radial-gradient(50% 48% at 52% 28%, var(--orb-3) 0%, transparent 70%)",
          "radial-gradient(45% 40% at 78% 14%, var(--accent-soft) 0%, transparent 65%)",
          "var(--vignette-bg)",
        ].join(", "),
      }}
    />
  );
}

export default React.memo(LiquidBackdrop);

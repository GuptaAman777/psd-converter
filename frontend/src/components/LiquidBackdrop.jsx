import React from "react";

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

export function applyThemeCssVars(themeName, settings = {}) {
  const isCustom = themeName === "Custom";
  const pal = isCustom
    ? buildCustomThemePalette(settings?.ui_custom_color || APPEARANCE_DEFAULTS.ui_custom_color)
    : LIQUID_THEMES[themeName] || LIQUID_THEMES["Blue (Default)"];
  const root = document.documentElement;
  const isOled = themeName === "Black (OLED Dark)";
  root.setAttribute("data-theme", "dark");
  root.style.setProperty("--accent", pal.accent);
  root.style.setProperty("--accent-hover", pal.accentHover);
  root.style.setProperty("--accent-soft", pal.accentSoft);
  root.style.setProperty("--accent-glow", pal.accentGlow);
  root.style.setProperty("--hero-start", pal.heroStart || pal.accentHover);
  root.style.setProperty("--hero-end", pal.heroEnd || pal.accent);
  root.style.setProperty("--bg-deep", pal.bgDeep);
  root.style.setProperty("--orb-1", pal.orb1);
  root.style.setProperty("--orb-2", pal.orb2);
  root.style.setProperty("--orb-3", pal.orb3);
  root.style.setProperty("--vignette-bg", pal.vignetteBg || DEFAULT_SURFACES.vignetteBg);
  root.style.setProperty("--dock-bg", pal.dockBg || DEFAULT_SURFACES.dockBg);
  root.style.setProperty("--panel-bg", pal.panelBg || DEFAULT_SURFACES.panelBg);
  root.style.setProperty("--card-bg", pal.cardBg || DEFAULT_SURFACES.cardBg);
  root.style.setProperty("--pill-bg", pal.pillBg || DEFAULT_SURFACES.pillBg);
  root.style.setProperty("--input-bg", pal.inputBg || DEFAULT_SURFACES.inputBg);
  root.style.setProperty("--input-focus-bg", pal.inputFocusBg || DEFAULT_SURFACES.inputFocusBg);
  root.style.setProperty("--select-option-bg", pal.selectOptionBg || DEFAULT_SURFACES.selectOptionBg);
  root.style.setProperty("--glass-border", pal.glassBorder || DEFAULT_SURFACES.glassBorder);
  root.style.setProperty("--glass-specular", pal.glassSpecular || DEFAULT_SURFACES.glassSpecular);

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

  // Sync documented Glisse optical glass tokens to active studio theme & Appearance controls
  root.setAttribute("data-theme", "dark");
  root.setAttribute("data-liquid-glass", liquidGlass ? "on" : "off");
  root.setAttribute("data-glisse-refraction", liquidGlass ? "on" : "off");
  root.style.setProperty("--lg-fill", isOled ? "#52525b" : pal.accent);
  root.style.setProperty("--lg-on", isOled ? "#30d158" : pal.accent);
  root.style.setProperty("--lg-corner-shape", cornerShape);

  if (liquidGlass) {
    root.style.setProperty(
      "--lg-glass",
      isOled
        ? "rgb(12 12 16 / 0.62)"
        : isCustom
        ? pal.glassTint
        : "rgb(26 34 56 / 0.34)"
    );
    root.style.setProperty(
      "--lg-surface",
      isOled
        ? "rgb(10 10 13 / 0.78)"
        : isCustom
        ? `color-mix(in srgb, ${pal.surfaceShade} 82%, transparent)`
        : "color-mix(in srgb, var(--bg-deep) 62%, rgb(22 30 52 / 0.76))"
    );
    root.style.setProperty("--it-menu-bg", "color-mix(in srgb, var(--bg-deep, #090e1c) 58%, transparent)");
    root.style.setProperty("--it-menu-rim", "0.42");
    for (const prop of [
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
      "--lg-field-shine",
      "--lg-field-saturate",
      "--lg-field-gain",
      "--lg-saturate",
      "--lg-gain",
      "--lg-segment-thumb",
    ]) {
      root.style.removeProperty(prop);
    }
    root.style.setProperty("--it-glass-blur", `${glassBlur}px`);
    root.style.setProperty("--it-menu-blur", `${menuBlur}px`);
    root.style.setProperty("--lg-glass-bend", String(glassBend));
    root.style.setProperty("--lg-glass-dispersion", String(glassDispersion));
    root.style.setProperty("--lg-rim-shine", String(rimShine));
  } else {
    root.style.setProperty(
      "--lg-glass",
      isOled
        ? "rgb(14 14 17)"
        : isCustom
        ? pal.surfaceShade
        : "color-mix(in srgb, var(--bg-deep) 78%, #1d263b 22%)"
    );
    root.style.setProperty(
      "--lg-within",
      isOled
        ? "rgb(23 23 28)"
        : isCustom
        ? pal.withinShade
        : "color-mix(in srgb, var(--bg-deep) 66%, #29344f 34%)"
    );
    root.style.setProperty(
      "--lg-within-active",
      isOled
        ? "rgb(34 34 40)"
        : isCustom
        ? pal.withinActiveShade
        : "color-mix(in srgb, var(--bg-deep) 56%, #364466 44%)"
    );
    root.style.setProperty(
      "--lg-glass-clear",
      isOled
        ? "rgb(20 20 25)"
        : isCustom
        ? pal.clearShade
        : "color-mix(in srgb, var(--bg-deep) 72%, #242e47 28%)"
    );
    root.style.setProperty(
      "--lg-glass-clear-active",
      isOled
        ? "rgb(30 30 36)"
        : isCustom
        ? pal.clearActiveShade
        : "color-mix(in srgb, var(--bg-deep) 62%, #313e5e 38%)"
    );
    root.style.setProperty(
      "--lg-sidebar-glass",
      isOled
        ? "rgb(11 11 14)"
        : isCustom
        ? pal.sidebarShade
        : "color-mix(in srgb, var(--bg-deep) 84%, #171f31 16%)"
    );
    root.style.setProperty(
      "--lg-glass-active",
      isOled
        ? "rgb(28 28 34)"
        : isCustom
        ? pal.withinActiveShade
        : "color-mix(in srgb, var(--bg-deep) 64%, #2d3957 36%)"
    );
    root.style.setProperty(
      "--lg-surface",
      isOled
        ? "rgb(12 12 15)"
        : isCustom
        ? pal.surfaceShade
        : "color-mix(in srgb, var(--bg-deep) 82%, #1d263b 18%)"
    );
    root.style.setProperty(
      "--lg-dialog-action",
      isOled
        ? "rgb(28 28 34)"
        : isCustom
        ? pal.withinShade
        : "color-mix(in srgb, var(--bg-deep) 66%, #29344f 34%)"
    );
    root.style.setProperty(
      "--lg-dialog-action-active",
      isOled
        ? "rgb(38 38 45)"
        : isCustom
        ? pal.withinActiveShade
        : "color-mix(in srgb, var(--bg-deep) 56%, #364466 44%)"
    );
    root.style.setProperty("--lg-edge", "rgb(255 255 255 / 0.11)");
    root.style.setProperty(
      "--lg-field-glass",
      isOled
        ? "rgb(20 20 24)"
        : isCustom
        ? pal.fieldShade
        : "color-mix(in srgb, var(--bg-deep) 72%, #232d45 28%)"
    );
    root.style.setProperty(
      "--lg-field-glass-active",
      isOled
        ? "rgb(30 30 36)"
        : isCustom
        ? pal.withinActiveShade
        : "color-mix(in srgb, var(--bg-deep) 60%, #303d5e 40%)"
    );
    root.style.setProperty("--lg-field-outline", "rgb(255 255 255 / 0.10)");
    root.style.setProperty("--lg-field-shade", "transparent");
    root.style.setProperty("--lg-field-shine", "0");
    root.style.setProperty("--lg-field-saturate", "1");
    root.style.setProperty("--lg-field-gain", "1");
    root.style.setProperty("--lg-saturate", "1");
    root.style.setProperty("--lg-gain", "1");
    root.style.setProperty("--lg-segment-thumb", "rgb(255 255 255 / 0.14)");
    root.style.setProperty(
      "--it-menu-bg",
      isOled
        ? "rgb(16 16 20)"
        : isCustom
        ? pal.menuShade
        : "color-mix(in srgb, var(--bg-deep, #090e1c) 84%, #1e283f 16%)"
    );
    root.style.setProperty("--it-menu-rim", "0");
    root.style.setProperty("--it-glass-blur", "0px");
    root.style.setProperty("--it-menu-blur", "0px");
    root.style.setProperty("--lg-glass-bend", "0");
    root.style.setProperty("--lg-glass-dispersion", "0");
    root.style.setProperty("--lg-rim-shine", "0");
  }
}

export default function LiquidBackdrop({ liquidGlass = false }) {
  return (
    <div
      data-glisse-backdrop={liquidGlass ? "" : undefined}
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
      style={{
        backgroundColor: "var(--bg-deep)",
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

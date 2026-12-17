import { useState, useEffect } from 'react';

export type ThemeId =
  | 'obsidian'
  | 'halal'
  | 'sakura'
  | 'toybox'
  | 'cyberpunk'
  | 'manga'
  | 'ghibli'
  | 'oled'
  | 'paper';

export type ThemeCategory =
  | 'all'
  | 'halal'
  | 'kawaii_girls'
  | 'kids_playful'
  | 'anime_manga'
  | 'nature_cozy'
  | 'focus_studio';

export type ScenicArtworkType = 
  | 'mosque_skyline' 
  | 'sakura_garden' 
  | 'toybox_valley' 
  | 'mecha_skyline' 
  | 'manga_screentone_burst' 
  | 'ghibli_meadow' 
  | 'monolith_circuits' 
  | 'lunar_stars' 
  | 'editorial_blueprint';

export type LogoEmblemType = 
  | 'halal_minaret' 
  | 'sakura_bloom' 
  | 'toybox_brick' 
  | 'mecha_hud' 
  | 'manga_stamp' 
  | 'ghibli_acorn' 
  | 'obsidian_core' 
  | 'oled_ring' 
  | 'editorial_quill';

export type ColorMode = 'light' | 'dark';

export interface ThemePalette {
  bg: string;
  surface: string;
  border: string;
  primary: string;
  accent: string;
  text: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  audienceLabel: string;
  category: ThemeCategory;
  isDark: boolean;
  fonts: {
    display: string;
    body: string;
    mono: string;
  };
  palette: ThemePalette;
  lightPalette?: ThemePalette;
  darkPalette?: ThemePalette;
  borderRadiusMode: 'bubbly' | 'rounded' | 'sharp' | 'pebble' | 'standard';
  patternType: 'arabesque' | 'petals' | 'confetti' | 'grid' | 'screentone' | 'botanical' | 'dots' | 'none';
  loaderType: 'star8' | 'blossom' | 'blocks' | 'radar' | 'speedline' | 'leaf' | 'orbit' | 'neon_pulse' | 'compass';
  scenicArtwork: ScenicArtworkType;
  logoEmblem: LogoEmblemType;
  badgeLabel: string;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'obsidian',
    name: 'Obsidian Moss',
    tagline: 'Deep Focus & Minimalist Velvet',
    audienceLabel: 'STEM, Engineering & Deep Work',
    category: 'focus_studio',
    isDark: true,
    fonts: {
      display: 'DM Sans',
      body: 'DM Sans',
      mono: 'JetBrains Mono',
    },
    palette: {
      bg: '#0A0A0B',
      surface: '#121316',
      border: '#202328',
      primary: '#57C564',
      accent: '#F59E0B',
      text: '#F8FAFC',
    },
    lightPalette: {
      bg: '#F4F7F4',
      surface: '#FFFFFF',
      border: '#D6E2D8',
      primary: '#2E8B45',
      accent: '#D97706',
      text: '#111815',
    },
    darkPalette: {
      bg: '#0A0A0B',
      surface: '#121316',
      border: '#202328',
      primary: '#57C564',
      accent: '#F59E0B',
      text: '#F8FAFC',
    },
    borderRadiusMode: 'standard',
    patternType: 'dots',
    loaderType: 'orbit',
    scenicArtwork: 'monolith_circuits',
    logoEmblem: 'obsidian_core',
    badgeLabel: 'Default Studio',
  },
  {
    id: 'halal',
    name: 'Halal Serenity',
    tagline: 'Islamic Geometric Harmony & Modesty',
    audienceLabel: 'Islamic & Contemplative Learners',
    category: 'halal',
    isDark: false,
    fonts: {
      display: 'Plus Jakarta Sans',
      body: 'DM Sans',
      mono: 'JetBrains Mono',
    },
    palette: {
      bg: '#FBF9F4',
      surface: '#FFFFFF',
      border: '#E3DCce',
      primary: '#047857',
      accent: '#D97706',
      text: '#1B2E26',
    },
    lightPalette: {
      bg: '#FBF9F4',
      surface: '#FFFFFF',
      border: '#E3DCce',
      primary: '#047857',
      accent: '#D97706',
      text: '#1B2E26',
    },
    darkPalette: {
      bg: '#0A1410',
      surface: '#11201A',
      border: '#1C362B',
      primary: '#10B981',
      accent: '#F59E0B',
      text: '#F0FDF4',
    },
    borderRadiusMode: 'rounded',
    patternType: 'arabesque',
    loaderType: 'star8',
    scenicArtwork: 'mosque_skyline',
    logoEmblem: 'halal_minaret',
    badgeLabel: 'Halal Edition',
  },
  {
    id: 'sakura',
    name: 'Sakura Bloom',
    tagline: 'Kawaii Pastel & Floral Cozy',
    audienceLabel: 'Girls & Pastel Aesthetic Lovers',
    category: 'kawaii_girls',
    isDark: false,
    fonts: {
      display: 'Nunito',
      body: 'Nunito',
      mono: 'JetBrains Mono',
    },
    palette: {
      bg: '#FFF5F7',
      surface: '#FFFFFF',
      border: '#FBCFE8',
      primary: '#EC4899',
      accent: '#A855F7',
      text: '#831843',
    },
    lightPalette: {
      bg: '#FFF5F7',
      surface: '#FFFFFF',
      border: '#FBCFE8',
      primary: '#EC4899',
      accent: '#A855F7',
      text: '#831843',
    },
    darkPalette: {
      bg: '#140A18',
      surface: '#1E1124',
      border: '#3D224B',
      primary: '#F472B6',
      accent: '#C084FC',
      text: '#FDF4FF',
    },
    borderRadiusMode: 'bubbly',
    patternType: 'petals',
    loaderType: 'blossom',
    scenicArtwork: 'sakura_garden',
    logoEmblem: 'sakura_bloom',
    badgeLabel: 'Kawaii Pastel',
  },
  {
    id: 'toybox',
    name: 'Toybox Bubbly',
    tagline: 'Tactile Claymorphism & Sunny Joy',
    audienceLabel: 'Children & Playful Elementary',
    category: 'kids_playful',
    isDark: false,
    fonts: {
      display: 'Fredoka',
      body: 'Nunito',
      mono: 'JetBrains Mono',
    },
    palette: {
      bg: '#FEFCE8',
      surface: '#FFFFFF',
      border: '#FDE047',
      primary: '#0284C7',
      accent: '#F59E0B',
      text: '#1E293B',
    },
    lightPalette: {
      bg: '#FEFCE8',
      surface: '#FFFFFF',
      border: '#FDE047',
      primary: '#0284C7',
      accent: '#F59E0B',
      text: '#1E293B',
    },
    darkPalette: {
      bg: '#0B132B',
      surface: '#131E3D',
      border: '#223463',
      primary: '#38BDF8',
      accent: '#FBBF24',
      text: '#F8FAFC',
    },
    borderRadiusMode: 'bubbly',
    patternType: 'confetti',
    loaderType: 'blocks',
    scenicArtwork: 'toybox_valley',
    logoEmblem: 'toybox_brick',
    badgeLabel: 'Kids Edition',
  },
  {
    id: 'cyberpunk',
    name: 'Neo-Tokyo Mecha',
    tagline: 'High-Tech HUD & Electric Neon',
    audienceLabel: 'Boys & Anime Sci-Fi Enthusiasts',
    category: 'anime_manga',
    isDark: true,
    fonts: {
      display: 'Chakra Petch',
      body: 'Chakra Petch',
      mono: 'JetBrains Mono',
    },
    palette: {
      bg: '#080A10',
      surface: '#0F131F',
      border: '#1E2640',
      primary: '#00F0FF',
      accent: '#FF007F',
      text: '#F0F6FC',
    },
    lightPalette: {
      bg: '#F1F5FA',
      surface: '#FFFFFF',
      border: '#CBD5E1',
      primary: '#0284C7',
      accent: '#DB2777',
      text: '#0F172A',
    },
    darkPalette: {
      bg: '#080A10',
      surface: '#0F131F',
      border: '#1E2640',
      primary: '#00F0FF',
      accent: '#FF007F',
      text: '#F0F6FC',
    },
    borderRadiusMode: 'sharp',
    patternType: 'grid',
    loaderType: 'radar',
    scenicArtwork: 'mecha_skyline',
    logoEmblem: 'mecha_hud',
    badgeLabel: 'Anime Mecha',
  },
  {
    id: 'manga',
    name: 'Manga Screentone',
    tagline: 'Dynamic Ink & Halftone Action',
    audienceLabel: 'Shonen Anime & Comic Fans',
    category: 'anime_manga',
    isDark: false,
    fonts: {
      display: 'DM Sans',
      body: 'DM Sans',
      mono: 'JetBrains Mono',
    },
    palette: {
      bg: '#FAFAFA',
      surface: '#FFFFFF',
      border: '#18181B',
      primary: '#DC2626',
      accent: '#F97316',
      text: '#09090B',
    },
    lightPalette: {
      bg: '#FAFAFA',
      surface: '#FFFFFF',
      border: '#18181B',
      primary: '#DC2626',
      accent: '#F97316',
      text: '#09090B',
    },
    darkPalette: {
      bg: '#0C0D10',
      surface: '#13151A',
      border: '#262933',
      primary: '#F43F5E',
      accent: '#FB923C',
      text: '#F8FAFC',
    },
    borderRadiusMode: 'sharp',
    patternType: 'screentone',
    loaderType: 'speedline',
    scenicArtwork: 'manga_screentone_burst',
    logoEmblem: 'manga_stamp',
    badgeLabel: 'Manga Comic',
  },
  {
    id: 'ghibli',
    name: 'Ghibli Nature',
    tagline: 'Warm Watercolor & Whimsical Foliage',
    audienceLabel: 'Cottagecore & Cozy Whimsy',
    category: 'nature_cozy',
    isDark: false,
    fonts: {
      display: 'Plus Jakarta Sans',
      body: 'Plus Jakarta Sans',
      mono: 'JetBrains Mono',
    },
    palette: {
      bg: '#F5F2EB',
      surface: '#FCFAF6',
      border: '#DCD5C5',
      primary: '#3B7A57',
      accent: '#C2593F',
      text: '#2C2621',
    },
    lightPalette: {
      bg: '#F5F2EB',
      surface: '#FCFAF6',
      border: '#DCD5C5',
      primary: '#3B7A57',
      accent: '#C2593F',
      text: '#2C2621',
    },
    darkPalette: {
      bg: '#0C1510',
      surface: '#132019',
      border: '#22382D',
      primary: '#4ADE80',
      accent: '#FB923C',
      text: '#F5F7F5',
    },
    borderRadiusMode: 'pebble',
    patternType: 'botanical',
    loaderType: 'leaf',
    scenicArtwork: 'ghibli_meadow',
    logoEmblem: 'ghibli_acorn',
    badgeLabel: 'Ghibli Whimsy',
  },
  {
    id: 'oled',
    name: 'OLED Midnight',
    tagline: 'Pure #000000 Battery Saver',
    audienceLabel: 'Night Shift & OLED Tablets',
    category: 'focus_studio',
    isDark: true,
    fonts: {
      display: 'DM Sans',
      body: 'DM Sans',
      mono: 'JetBrains Mono',
    },
    palette: {
      bg: '#000000',
      surface: '#0A0A0A',
      border: '#222222',
      primary: '#10B981',
      accent: '#3B82F6',
      text: '#FFFFFF',
    },
    lightPalette: {
      bg: '#FFFFFF',
      surface: '#F7F8FA',
      border: '#D4D4D8',
      primary: '#059669',
      accent: '#2563EB',
      text: '#09090B',
    },
    darkPalette: {
      bg: '#000000',
      surface: '#0A0A0A',
      border: '#222222',
      primary: '#10B981',
      accent: '#3B82F6',
      text: '#FFFFFF',
    },
    borderRadiusMode: 'standard',
    patternType: 'none',
    loaderType: 'neon_pulse',
    scenicArtwork: 'lunar_stars',
    logoEmblem: 'oled_ring',
    badgeLabel: 'OLED Pure Black',
  },
  {
    id: 'paper',
    name: 'Clean Daylight',
    tagline: 'Crisp Editorial Paper Daylight',
    audienceLabel: 'High-Brightness Reading',
    category: 'focus_studio',
    isDark: false,
    fonts: {
      display: 'Plus Jakarta Sans',
      body: 'DM Sans',
      mono: 'JetBrains Mono',
    },
    palette: {
      bg: '#F8F9FA',
      surface: '#FFFFFF',
      border: '#E2E5E9',
      primary: '#3BA849',
      accent: '#D97706',
      text: '#121417',
    },
    lightPalette: {
      bg: '#F8F9FA',
      surface: '#FFFFFF',
      border: '#E2E5E9',
      primary: '#3BA849',
      accent: '#D97706',
      text: '#121417',
    },
    darkPalette: {
      bg: '#0D0F12',
      surface: '#14171D',
      border: '#262B35',
      primary: '#57C564',
      accent: '#F59E0B',
      text: '#F8FAFC',
    },
    borderRadiusMode: 'standard',
    patternType: 'none',
    loaderType: 'compass',
    scenicArtwork: 'editorial_blueprint',
    logoEmblem: 'editorial_quill',
    badgeLabel: 'Daylight Mode',
  },
];

const THEME_STORAGE_KEY = 'coursenest_active_theme_v3';
const COLOR_MODE_STORAGE_KEY = 'coursenest_color_mode_v1';

export function getThemeById(id: string): ThemeDefinition {
  return THEMES.find((t) => t.id === id) || THEMES[0]!;
}

export function getThemePalette(theme: ThemeDefinition, colorMode: ColorMode): ThemePalette {
  if (colorMode === 'dark') {
    return theme.darkPalette || theme.palette;
  }
  return theme.lightPalette || theme.palette;
}

export function getCurrentThemeId(): ThemeId {
  try {
    let saved = (localStorage.getItem(THEME_STORAGE_KEY) ||
      localStorage.getItem('coursenest_active_theme_id') ||
      (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(THEME_STORAGE_KEY) : null)) as ThemeId;

    if (!saved && typeof document !== 'undefined') {
      const match = document.cookie.match(/(?:^|; )cn_active_theme=([^;]*)/);
      if (match && match[1]) saved = match[1] as ThemeId;
    }

    if (saved && THEMES.some((t) => t.id === saved)) {
      return saved;
    }
    // Backward compatibility with legacy cn-theme ('dark' | 'light')
    const legacy = localStorage.getItem('cn-theme');
    if (legacy === 'light') return 'paper';
    if (legacy === 'dark') return 'obsidian';
  } catch {}
  return 'manga';
}

export function getCurrentColorMode(): ColorMode {
  try {
    const saved =
      localStorage.getItem(COLOR_MODE_STORAGE_KEY) ||
      (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(COLOR_MODE_STORAGE_KEY) : null);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }

    if (typeof document !== 'undefined') {
      const match = document.cookie.match(/(?:^|; )cn_color_mode=([^;]*)/);
      if (match && (match[1] === 'light' || match[1] === 'dark')) {
        return match[1];
      }
    }

    const legacy = localStorage.getItem('cn-theme');
    if (legacy === 'light' || legacy === 'dark') {
      return legacy;
    }

    return getThemeById(getCurrentThemeId()).isDark ? 'dark' : 'light';
  } catch {}
  return 'dark';
}

function syncDocumentThemeAttributes(themeId: ThemeId, colorMode: ColorMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', themeId);
  if (colorMode === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  const metaScheme = document.querySelector('meta[name="color-scheme"]');
  if (metaScheme) {
    metaScheme.setAttribute('content', colorMode);
  }
}

export function applyTheme(themeId: ThemeId, explicitColorMode?: ColorMode): void {
  try {
    const theme = getThemeById(themeId);
    const colorMode: ColorMode = explicitColorMode ?? getCurrentColorMode();

    localStorage.setItem(THEME_STORAGE_KEY, themeId);
    localStorage.setItem('coursenest_active_theme_id', themeId);
    localStorage.setItem(COLOR_MODE_STORAGE_KEY, colorMode);
    localStorage.setItem('cn-theme', colorMode);
    if (colorMode === 'dark') {
      localStorage.setItem('cn_last_dark_theme', themeId);
    } else {
      localStorage.setItem('cn_last_light_theme', themeId);
    }

    try {
      sessionStorage.setItem(THEME_STORAGE_KEY, themeId);
      sessionStorage.setItem(COLOR_MODE_STORAGE_KEY, colorMode);
    } catch {}

    try {
      document.cookie = `cn_active_theme=${themeId};path=/;max-age=31536000;SameSite=Lax`;
      document.cookie = `cn_color_mode=${colorMode};path=/;max-age=31536000;SameSite=Lax`;
    } catch {}

    // Persist to Electron desktop main process preference file if available
    try {
      const win = typeof window !== 'undefined' ? (window as any) : null;
      if (win?.__ELECTRON__?.theme?.setTheme) {
        win.__ELECTRON__.theme.setTheme(themeId);
      } else if (win?.electronAPI?.theme?.setTheme) {
        win.electronAPI.theme.setTheme(themeId);
      }
    } catch {}

    syncDocumentThemeAttributes(themeId, colorMode);

    window.dispatchEvent(
      new CustomEvent('coursenest_theme_changed', {
        detail: { themeId, colorMode, theme },
      }),
    );
  } catch (err) {
    console.warn('Failed to apply theme:', err);
  }
}

export function setColorMode(mode: ColorMode): void {
  applyTheme(getCurrentThemeId(), mode);
}

export function toggleColorMode(): ColorMode {
  const next: ColorMode = getCurrentColorMode() === 'dark' ? 'light' : 'dark';
  applyTheme(getCurrentThemeId(), next);
  return next;
}

export function useTheme() {
  const [themeId, setThemeId] = useState<ThemeId>(getCurrentThemeId);
  const [colorMode, setColorModeState] = useState<ColorMode>(getCurrentColorMode);

  useEffect(() => {
    // Initial sync from local storage / cookie
    const current = getCurrentThemeId();
    const currentMode = getCurrentColorMode();
    syncDocumentThemeAttributes(current, currentMode);

    // In Electron desktop environment, verify against native preferences file
    const win = typeof window !== 'undefined' ? (window as any) : null;
    const desktopThemeGetter = win?.__ELECTRON__?.theme?.getTheme || win?.electronAPI?.theme?.getTheme;
    if (desktopThemeGetter) {
      desktopThemeGetter().then((savedNativeTheme: string | null) => {
        if (savedNativeTheme && THEMES.some((t) => t.id === savedNativeTheme) && savedNativeTheme !== current) {
          applyTheme(savedNativeTheme as ThemeId, getCurrentColorMode());
          setThemeId(savedNativeTheme as ThemeId);
        }
      }).catch(() => {});
    }

    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ themeId?: ThemeId; colorMode?: ColorMode }>;
      setThemeId(customEvent.detail?.themeId || getCurrentThemeId());
      setColorModeState(customEvent.detail?.colorMode || getCurrentColorMode());
    };

    window.addEventListener('coursenest_theme_changed', handleThemeChange);
    return () => {
      window.removeEventListener('coursenest_theme_changed', handleThemeChange);
    };
  }, []);

  const currentTheme = getThemeById(themeId);
  const activePalette = getThemePalette(currentTheme, colorMode);

  const setTheme = (nextId: ThemeId, mode?: ColorMode) => {
    const targetMode = mode ?? colorMode;
    applyTheme(nextId, targetMode);
    setThemeId(nextId);
    setColorModeState(targetMode);
  };

  const updateColorMode = (nextMode: ColorMode) => {
    applyTheme(themeId, nextMode);
    setColorModeState(nextMode);
  };

  const toggleMode = () => {
    const next: ColorMode = colorMode === 'dark' ? 'light' : 'dark';
    updateColorMode(next);
    return next;
  };

  return {
    themeId,
    colorMode,
    isDark: colorMode === 'dark',
    currentTheme,
    activePalette,
    setTheme,
    setColorMode: updateColorMode,
    toggleColorMode: toggleMode,
    availableThemes: THEMES,
  };
}

// -- Layout --

export interface LayoutConfig {
  windowSize: { width: number; height: number }
  resizable: boolean
  widgets: WidgetPlacement[]
  snapToGrid: number | null
  snapToWidgets: boolean
  snapToEdges: boolean
}

export interface WidgetPlacement {
  widgetId: string
  x: number
  y: number
  width: number
  height: number
  visible: boolean
  locked: boolean
  zIndex: number
  config?: Record<string, unknown>
}

// -- Aesthetic --

export interface AestheticConfig {
  backgroundColor: string
  backgroundTexture?: string
  borderRadius: number
  fontFamily: string
  fontFamilyMono: string
  colors: {
    primary: string
    secondary: string
    accent: string
    text: string
    textMuted: string
    surface: string
    surfaceBorder: string
    highlight: string
    danger: string
  }
  buttons: {
    style: 'flat' | 'raised' | 'skeuomorphic' | 'outlined' | 'custom'
    texture?: string
    hoverEffect: 'glow' | 'brighten' | 'scale' | 'none'
    activeEffect: 'depress' | 'invert' | 'glow' | 'none'
    borderRadius: number
  }
  knobs: {
    style: 'minimal' | 'metallic' | 'wooden' | 'digital' | 'custom'
    texture?: string
    indicatorStyle: 'line' | 'dot' | 'glow'
    size: number
  }
  sliders: {
    trackStyle: 'thin' | 'groove' | 'channel'
    thumbStyle: 'circle' | 'rectangle' | 'custom'
    thumbTexture?: string
    fillColor: string
  }
  displays: {
    style: 'lcd' | 'led' | 'oled' | 'crt' | 'plain'
    fontFamily?: string
    textColor: string
    backgroundColor: string
    scanlines: boolean
    glow: boolean
    glowColor?: string
  }
  widgetChrome: {
    borderWidth: number
    borderColor: string
    borderStyle: 'solid' | 'groove' | 'ridge' | 'double' | 'none'
    headerHeight: number
    headerColor: string
    shadow: string
    texture?: string
  }
}

// -- ThemePack --

import type { EffectConfig } from './visualization'

export interface ThemePack {
  id: string
  name: string
  author: string
  version: string
  description: string
  layout: LayoutConfig
  customWidgets?: CustomWidgetDef[]
  aesthetic: AestheticConfig
  vizDefaults?: {
    preferredStyles: string[]
    postProcessing: EffectConfig[]
    colorPalette: string[]
  }
  assets: {
    textures: Record<string, string>
    fonts: Record<string, string>
    icons: Record<string, string>
    sounds?: Record<string, string>
  }
}

export interface CustomWidgetDef {
  id: string // prefixed with theme id: "retro-radio.vu-meter"
  name: string
  description: string
  defaultSize: { width: number; height: number }
  resizable: boolean | 'width' | 'height'
  component: string // path to React component within theme pack
  defaultConfig?: Record<string, unknown>
}

// -- Module interfaces --

export interface IThemeManager {
  loadTheme(themeId: string): void
  getCurrentTheme(): ThemePack
  getAvailableThemes(): ThemePack[]
  exportTheme(): string // serialized theme pack
  importTheme(path: string): void
}

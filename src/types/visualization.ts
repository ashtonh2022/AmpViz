import type * as THREE from 'three'
import type { AnalysisFrame } from './audio'

// -- Data types --

export interface VisualEvents {
  beatPulse: boolean
  beatIntensity: number // 0-1
  onsetFlash: boolean
  onsetIntensity: number
  sectionChanged: boolean
  newSection: string | null
  isClimax: boolean
  rhythmClass: 'sparse' | 'steady' | 'dense' | 'chaotic'
  pitchContour: 'rising' | 'falling' | 'sustained' | 'erratic' | 'none'
}

export interface StyleConfig {
  [key: string]: number | string | boolean
}

export interface EffectConfig {
  effect: string
  enabled: boolean
  params: Record<string, number>
}

// -- Module interfaces --

export interface VisualStyle {
  id: string
  name: string
  category: 'graph' | 'ambient' | 'particle' | 'geometric' | 'background'
  layers: number
  init(scene: THREE.Scene, canvas?: HTMLCanvasElement): void
  update(frame: AnalysisFrame, events: VisualEvents, dt: number): void
  dispose(): void
  getConfig(): StyleConfig
  setConfig(config: Partial<StyleConfig>): void
}

export interface IVisualEventDetector {
  detect(frame: AnalysisFrame): VisualEvents
}

export interface IVisualizationEngine {
  init(canvas: HTMLCanvasElement): void
  setStyle(styleId: string): void
  addBackgroundLayer(layerId: string): void
  render(): void
  dispose(): void
}

export interface ILayerCompositor {
  addLayer(
    style: VisualStyle,
    zIndex: number,
    blendMode: string,
    opacity: number
  ): void
  removeLayer(styleId: string): void
  compose(): void
}

export interface IPostProcessor {
  setEffects(effectConfig: EffectConfig[]): void
  render(scene: THREE.Scene, camera: THREE.Camera): void
}

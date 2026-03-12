import * as THREE from 'three'
import type { IVisualizationEngine, VisualStyle } from '../types/visualization'
import { VisualEventDetector } from './visual-event-detector'
import { WireframeTerrain } from './styles/wireframe-terrain'
import { useAppStore } from '../core/state'

/**
 * Three.js scene setup and render loop.
 * Reads AnalysisFrame from the Zustand store each frame, runs it through
 * VisualEventDetector, and calls the active style's update method.
 */
export class VisualizationEngine implements IVisualizationEngine {
  private renderer: THREE.WebGLRenderer | null = null
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera | null = null
  private eventDetector = new VisualEventDetector()
  private animFrameId: number | null = null
  private resizeObserver: ResizeObserver | null = null
  private lastTime = 0

  // Style registry and active style
  private styles = new Map<string, VisualStyle>()
  private activeStyle: VisualStyle | null = null

  constructor() {
    // Register built-in styles
    this.styles.set('wireframe-terrain', new WireframeTerrain())
  }

  init(canvas: HTMLCanvasElement): void {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setClearColor(0x0a0a0a)

    const width = canvas.clientWidth
    const height = canvas.clientHeight
    this.renderer.setSize(width, height, false)

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100)
    this.camera.position.set(0, 4, 6)
    this.camera.lookAt(0, 0, -4)

    // Handle resize
    this.resizeObserver = new ResizeObserver((entries) => {
      if (!this.renderer || !this.camera) return
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect
        if (w === 0 || h === 0) continue
        this.renderer.setSize(w, h, false)
        this.camera.aspect = w / h
        this.camera.updateProjectionMatrix()
      }
    })
    this.resizeObserver.observe(canvas)

    // Set default style
    this.setStyle('wireframe-terrain')

    // Start render loop
    this.lastTime = performance.now()
    this.startLoop()
  }

  setStyle(styleId: string): void {
    // Dispose current style
    if (this.activeStyle) {
      this.activeStyle.dispose()
      // Clear scene of style objects (keep lights etc.)
      while (this.scene.children.length > 0) {
        this.scene.remove(this.scene.children[0])
      }
    }

    const style = this.styles.get(styleId)
    if (!style) return

    style.init(this.scene)
    this.activeStyle = style
    this.eventDetector.reset()
  }

  addBackgroundLayer(_layerId: string): void {
    // Phase 2 — LayerCompositor will handle background layers
  }

  render(): void {
    if (!this.renderer || !this.camera || !this.activeStyle) return

    const now = performance.now()
    const dt = (now - this.lastTime) / 1000
    this.lastTime = now

    const frame = useAppStore.getState().analysis.currentFrame
    const events = this.eventDetector.detect(frame)

    this.activeStyle.update(frame, events, dt)
    this.renderer.render(this.scene, this.camera)
  }

  dispose(): void {
    this.stopLoop()
    this.resizeObserver?.disconnect()
    this.resizeObserver = null
    this.activeStyle?.dispose()
    this.renderer?.dispose()
    this.renderer = null
    this.camera = null
    this.activeStyle = null
  }

  private startLoop(): void {
    const loop = () => {
      this.animFrameId = requestAnimationFrame(loop)
      this.render()
    }
    this.animFrameId = requestAnimationFrame(loop)
  }

  private stopLoop(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId)
      this.animFrameId = null
    }
  }
}

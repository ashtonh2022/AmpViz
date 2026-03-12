import * as THREE from 'three'
import type { AnalysisFrame } from '../../types/audio'
import type { VisualStyle, VisualEvents, StyleConfig } from '../../types/visualization'

/**
 * Wireframe Terrain — a scrolling grid of vertices whose height is driven
 * by frequency band data. Pure function of AnalysisFrame and VisualEvents.
 * No access to Electron, DOM, or audio nodes.
 *
 * Audio-to-visual mapping:
 * - Low frequencies → large terrain displacement, deep colors
 * - High frequencies → fine detail, bright shimmer on peaks
 * - Beat hit → terrain spike + brightness flash
 * - Section change → palette hue shift
 * - Climax → max displacement and saturation
 * - Pitch contour → terrain tilt direction
 */

const GRID_WIDTH = 80
const GRID_DEPTH = 60
const CELL_SIZE = 0.25

export class WireframeTerrain implements VisualStyle {
  readonly id = 'wireframe-terrain'
  readonly name = 'Wireframe Terrain'
  readonly category = 'geometric' as const
  readonly layers = 1

  private mesh: THREE.LineSegments | null = null
  private geometry: THREE.BufferGeometry | null = null
  private material: THREE.LineBasicMaterial | null = null
  private positions: Float32Array | null = null
  private colors: Float32Array | null = null

  // Height history: each row is a snapshot of frequency-driven heights.
  // Rows scroll forward (toward camera) each frame.
  private heightGrid: Float32Array[] = []

  // Config
  private config: Required<WireframeTerrainConfig> = {
    heightScale: 3.0,
    scrollSpeed: 0.08,
    baseHue: 0.45, // cyan-ish
    beatFlashIntensity: 1.5,
    climaxMultiplier: 2.0,
  }

  // State
  private scrollAccum = 0
  private hueOffset = 0
  private flashDecay = 0

  init(scene: THREE.Scene): void {
    // Build line geometry for a grid
    const vertexCount = this.calcVertexCount()
    this.positions = new Float32Array(vertexCount * 3)
    this.colors = new Float32Array(vertexCount * 3)

    this.geometry = new THREE.BufferGeometry()
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3))
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3))

    this.material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
    })

    this.mesh = new THREE.LineSegments(this.geometry, this.material)
    scene.add(this.mesh)

    // Initialize height grid with zeros
    for (let z = 0; z < GRID_DEPTH; z++) {
      this.heightGrid.push(new Float32Array(GRID_WIDTH))
    }
  }

  update(frame: AnalysisFrame, events: VisualEvents, dt: number): void {
    if (!this.positions || !this.colors || !this.geometry) return

    // Scroll accumulator — when it crosses threshold, shift rows
    this.scrollAccum += this.config.scrollSpeed * (1 + frame.energy)
    if (this.scrollAccum >= 1) {
      this.scrollAccum -= 1
      this.shiftRows()
      this.generateFrontRow(frame)
    }

    // Beat flash
    if (events.beatPulse) {
      this.flashDecay = this.config.beatFlashIntensity * events.beatIntensity
    }
    this.flashDecay *= 0.88 // decay per frame

    // Section change: shift base hue
    if (events.sectionChanged) {
      this.hueOffset += 0.15
    }

    // Climax: boost everything
    const climaxMul = events.isClimax ? this.config.climaxMultiplier : 1

    // Rebuild vertex positions and colors
    this.buildVertices(frame, climaxMul)

    this.geometry.attributes.position.needsUpdate = true
    this.geometry.attributes.color.needsUpdate = true
  }

  dispose(): void {
    this.geometry?.dispose()
    this.material?.dispose()
    this.mesh = null
    this.geometry = null
    this.material = null
    this.positions = null
    this.colors = null
    this.heightGrid = []
  }

  getConfig(): StyleConfig {
    return { ...this.config }
  }

  setConfig(config: Partial<StyleConfig>): void {
    Object.assign(this.config, config)
  }

  // -- Internal --

  private generateFrontRow(frame: AnalysisFrame): void {
    const row = this.heightGrid[0]
    const bands = frame.bands
    const bandValues = [
      bands.sub, bands.bass, bands.lowMid, bands.mid,
      bands.highMid, bands.presence, bands.brilliance,
    ]

    for (let x = 0; x < GRID_WIDTH; x++) {
      // Map x position to a blend of frequency bands
      const t = x / GRID_WIDTH
      const bandIdx = t * (bandValues.length - 1)
      const lo = Math.floor(bandIdx)
      const hi = Math.min(lo + 1, bandValues.length - 1)
      const frac = bandIdx - lo
      const bandValue = bandValues[lo] * (1 - frac) + bandValues[hi] * frac

      // Add some variation from spectral centroid and waveform
      const waveIdx = Math.floor(t * (frame.waveform.length - 1))
      const waveContrib = frame.waveform.length > 0
        ? Math.abs(frame.waveform[waveIdx]) * 0.3
        : 0

      row[x] = bandValue + waveContrib
    }
  }

  private shiftRows(): void {
    // Move each row one step further from camera, drop the last
    const last = this.heightGrid.pop()!
    last.fill(0)
    this.heightGrid.unshift(last)
  }

  private buildVertices(frame: AnalysisFrame, climaxMul: number): void {
    const pos = this.positions!
    const col = this.colors!
    const scale = this.config.heightScale * climaxMul
    const halfW = (GRID_WIDTH * CELL_SIZE) / 2
    const baseHue = (this.config.baseHue + this.hueOffset) % 1

    let vi = 0 // vertex index

    const tmpColor = new THREE.Color()

    for (let z = 0; z < GRID_DEPTH; z++) {
      for (let x = 0; x < GRID_WIDTH; x++) {
        const h = this.heightGrid[z][x] * scale
        const px = x * CELL_SIZE - halfW
        const pz = -z * CELL_SIZE // scroll toward camera (negative z)
        const py = h

        // Depth fade: rows further away are dimmer
        const depthFade = 1 - z / GRID_DEPTH

        // Height-based color: low = deep hue, high = bright/shifted
        const heightNorm = Math.min(1, h / scale)
        const hue = (baseHue + heightNorm * 0.15) % 1
        const sat = 0.6 + heightNorm * 0.4
        const light = (0.2 + heightNorm * 0.5 + this.flashDecay * 0.3) * depthFade

        tmpColor.setHSL(hue, sat, Math.min(1, light))

        // Horizontal segments (x to x+1)
        if (x < GRID_WIDTH - 1) {
          const hNext = this.heightGrid[z][x + 1] * scale
          const pxNext = (x + 1) * CELL_SIZE - halfW
          const pyNext = hNext

          // Start vertex
          pos[vi * 3] = px
          pos[vi * 3 + 1] = py
          pos[vi * 3 + 2] = pz
          col[vi * 3] = tmpColor.r
          col[vi * 3 + 1] = tmpColor.g
          col[vi * 3 + 2] = tmpColor.b
          vi++

          // End vertex
          const hNextNorm = Math.min(1, hNext / scale)
          const hueN = (baseHue + hNextNorm * 0.15) % 1
          const lightN = (0.2 + hNextNorm * 0.5 + this.flashDecay * 0.3) * depthFade
          tmpColor.setHSL(hueN, 0.6 + hNextNorm * 0.4, Math.min(1, lightN))

          pos[vi * 3] = pxNext
          pos[vi * 3 + 1] = pyNext
          pos[vi * 3 + 2] = pz
          col[vi * 3] = tmpColor.r
          col[vi * 3 + 1] = tmpColor.g
          col[vi * 3 + 2] = tmpColor.b
          vi++
        }

        // Depth segments (z to z+1)
        if (z < GRID_DEPTH - 1) {
          const hDown = this.heightGrid[z + 1][x] * scale
          const pzDown = -(z + 1) * CELL_SIZE

          // Start vertex (same position as current)
          tmpColor.setHSL(hue, sat, Math.min(1, light))
          pos[vi * 3] = px
          pos[vi * 3 + 1] = py
          pos[vi * 3 + 2] = pz
          col[vi * 3] = tmpColor.r
          col[vi * 3 + 1] = tmpColor.g
          col[vi * 3 + 2] = tmpColor.b
          vi++

          // End vertex
          const depthFadeDown = 1 - (z + 1) / GRID_DEPTH
          const hDownNorm = Math.min(1, hDown / scale)
          const lightD = (0.2 + hDownNorm * 0.5 + this.flashDecay * 0.3) * depthFadeDown
          tmpColor.setHSL(
            (baseHue + hDownNorm * 0.15) % 1,
            0.6 + hDownNorm * 0.4,
            Math.min(1, lightD)
          )

          pos[vi * 3] = px
          pos[vi * 3 + 1] = hDown
          pos[vi * 3 + 2] = pzDown
          col[vi * 3] = tmpColor.r
          col[vi * 3 + 1] = tmpColor.g
          col[vi * 3 + 2] = tmpColor.b
          vi++
        }
      }
    }
  }

  /**
   * Total vertices needed for LineSegments:
   * Horizontal lines: (GRID_WIDTH - 1) * GRID_DEPTH * 2 vertices
   * Depth lines: GRID_WIDTH * (GRID_DEPTH - 1) * 2 vertices
   */
  private calcVertexCount(): number {
    const horizontal = (GRID_WIDTH - 1) * GRID_DEPTH * 2
    const depth = GRID_WIDTH * (GRID_DEPTH - 1) * 2
    return horizontal + depth
  }
}

interface WireframeTerrainConfig {
  heightScale: number
  scrollSpeed: number
  baseHue: number
  beatFlashIntensity: number
  climaxMultiplier: number
}

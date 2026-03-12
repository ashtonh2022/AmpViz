import { useEffect, useRef } from 'react'
import { VisualizationEngine } from '../../visualization/visualization-engine'

export function Visualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<VisualizationEngine | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const engine = new VisualizationEngine()
    engine.init(canvas)
    engineRef.current = engine

    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="visualizer-canvas"
    />
  )
}

import { useEffect, useRef } from 'react'
import { useAppStore } from '../../core/state'

export function Oscilloscope() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number>(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const draw = () => {
      animRef.current = requestAnimationFrame(draw)

      const { width, height } = canvas.getBoundingClientRect()
      canvas.width = width * devicePixelRatio
      canvas.height = height * devicePixelRatio
      ctx.scale(devicePixelRatio, devicePixelRatio)

      const waveform = useAppStore.getState().analysis.currentFrame.waveform

      ctx.fillStyle = '#0a0a0a'
      ctx.fillRect(0, 0, width, height)

      if (waveform.length === 0) {
        ctx.scale(1 / devicePixelRatio, 1 / devicePixelRatio)
        return
      }

      ctx.strokeStyle = '#00ff88'
      ctx.lineWidth = 1.5
      ctx.beginPath()

      const sliceWidth = width / waveform.length
      let x = 0

      for (let i = 0; i < waveform.length; i++) {
        const y = (0.5 + waveform[i] * 0.5) * height
        if (i === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
        x += sliceWidth
      }

      ctx.stroke()
      ctx.scale(1 / devicePixelRatio, 1 / devicePixelRatio)
    }

    animRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(animRef.current)
  }, [])

  return <canvas ref={canvasRef} className="oscilloscope-canvas" />
}

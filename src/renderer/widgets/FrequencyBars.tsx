import { useEffect, useRef } from 'react'
import { useAppStore } from '../../core/state'

const BAR_LABELS = ['SUB', 'BASS', 'LO', 'MID', 'HI', 'PRES', 'BRIL']

export function FrequencyBars() {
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

      const bands = useAppStore.getState().analysis.currentFrame.bands
      const values = [
        bands.sub, bands.bass, bands.lowMid, bands.mid,
        bands.highMid, bands.presence, bands.brilliance,
      ]

      ctx.fillStyle = '#0a0a0a'
      ctx.fillRect(0, 0, width, height)

      const barCount = values.length
      const gap = 3
      const barWidth = (width - gap * (barCount + 1)) / barCount
      const labelHeight = 14

      for (let i = 0; i < barCount; i++) {
        const x = gap + i * (barWidth + gap)
        const barHeight = values[i] * (height - labelHeight - 4)

        // Gradient from green (low) to cyan (high)
        const hue = 140 + (1 - values[i]) * 40 // 140-180
        ctx.fillStyle = `hsl(${hue}, 80%, ${30 + values[i] * 40}%)`
        ctx.fillRect(x, height - labelHeight - barHeight, barWidth, barHeight)

        // Label
        ctx.fillStyle = '#888888'
        ctx.font = '9px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(BAR_LABELS[i], x + barWidth / 2, height - 2)
      }

      ctx.scale(1 / devicePixelRatio, 1 / devicePixelRatio)
    }

    animRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(animRef.current)
  }, [])

  return <canvas ref={canvasRef} className="frequency-bars-canvas" />
}

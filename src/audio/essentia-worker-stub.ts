import type { IEssentiaWorker, PrecomputedAnalysis } from '../types/audio'

/**
 * Stub only — real implementation requires Essentia.js WASM in a Web Worker.
 * Returns plausible fake data for development.
 */
export class EssentiaWorkerStub implements IEssentiaWorker {
  async analyze(_buffer: ArrayBuffer): Promise<PrecomputedAnalysis> {
    const keys = [
      'C major', 'G major', 'D major', 'A minor', 'E minor', 'F major',
      'Bb major', 'D minor', 'A major', 'F# minor',
    ]

    const bpm = 80 + Math.random() * 60 // 80-140
    const beatInterval = 60 / bpm
    const duration = 180 // assume 3 min

    const beats: number[] = []
    for (let t = 0; t < duration; t += beatInterval) {
      beats.push(t)
    }

    const sectionLabels = ['intro', 'verse', 'chorus', 'verse', 'chorus', 'outro']
    const sectionDuration = duration / sectionLabels.length
    const sections = sectionLabels.map((label, i) => ({
      start: i * sectionDuration,
      end: (i + 1) * sectionDuration,
      label,
      energy: label === 'chorus' ? 0.8 : label === 'intro' || label === 'outro' ? 0.3 : 0.5,
    }))

    const onsets = beats.slice()
    // Add some offbeats
    for (let i = 0; i < beats.length - 1; i++) {
      if (Math.random() > 0.5) {
        onsets.push(beats[i] + beatInterval * 0.5)
      }
    }
    onsets.sort((a, b) => a - b)

    return {
      bpm: Math.round(bpm),
      beats,
      sections,
      key: keys[Math.floor(Math.random() * keys.length)],
      timeSignature: '4/4',
      onsets,
      onsetStrengths: onsets.map(() => 0.3 + Math.random() * 0.7),
    }
  }
}

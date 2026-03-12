import { useState, useCallback, type DragEvent, type ReactNode } from 'react'
import type { PlaybackController } from '../../audio/playback-controller'
import type { TrackMetadata } from '../../types/state'

interface FileDropProps {
  controller: PlaybackController
  children: ReactNode
}

/** Convert an OS file path to an ampviz:// URL the renderer can fetch */
function toAmpvizUrl(osPath: string): string {
  return 'ampviz://file/' + encodeURIComponent(osPath)
}

function filePathToTrack(filePath: string): TrackMetadata {
  const name = filePath.split(/[/\\]/).pop() ?? filePath
  const title = name.replace(/\.[^.]+$/, '')
  return {
    id: filePath,
    title,
    artist: 'Unknown Artist',
    album: 'Unknown Album',
    duration: 0,
    filePath: toAmpvizUrl(filePath),
  }
}

export function FileDrop({ controller, children }: FileDropProps) {
  const [dragOver, setDragOver] = useState(false)

  const handleDrop = useCallback((e: DragEvent) => {
    e.preventDefault()
    setDragOver(false)

    const files = Array.from(e.dataTransfer.files)
    const audioFile = files.find((f) =>
      /\.(mp3|wav|ogg|flac|aac|m4a|webm|opus)$/i.test(f.name)
    )

    if (audioFile) {
      // In Electron, dropped files have a path property
      const filePath = (audioFile as File & { path?: string }).path ?? audioFile.name
      const track = filePathToTrack(filePath)
      controller.loadTrack(track)
      controller.play()
    }
  }, [controller])

  const handleDragOver = useCallback((e: DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setDragOver(false)
  }, [])

  return (
    <div
      className={`file-drop ${dragOver ? 'file-drop--active' : ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      {children}
      {dragOver && (
        <div className="file-drop-overlay">
          Drop audio file
        </div>
      )}
    </div>
  )
}

interface OpenFileButtonProps {
  controller: PlaybackController
}

export function OpenFileButton({ controller }: OpenFileButtonProps) {
  const handleClick = async () => {
    const filePaths = await window.electronAPI.openFileDialog()
    if (!filePaths || filePaths.length === 0) return

    const track = filePathToTrack(filePaths[0])
    controller.loadTrack(track)
    controller.play()
  }

  return (
    <button className="open-file-btn" onClick={handleClick} title="Open audio file">
      Open
    </button>
  )
}

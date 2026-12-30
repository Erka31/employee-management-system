import { useEffect, useState } from 'react'

const DURATION = 5000
const UNDO_DURATION = 10000

// Мэдэгдэл. "Буцаах" товчтой бол удаан харагдана. Хулгана эсвэл фокус дээр нь байх хооронд
// хугацаа зогсоно, тиймээс уншиж амжаагүй хүнд алга болохгүй.
export default function Toast({ notice, onUndo, onDone }) {
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (!notice || paused) return
    const timer = setTimeout(onDone, notice.undo ? UNDO_DURATION : DURATION)
    return () => clearTimeout(timer)
  }, [notice, paused, onDone])

  return (
    <div
      className="toast"
      role="status"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {notice && (
        <p>
          {notice.text}
          {notice.undo && (
            <button
              type="button"
              onClick={() => {
                // Товч алга болоход blur үйл явдал гарахгүй тул энд тайлна
                setPaused(false)
                onUndo()
              }}
            >
              Буцаах
            </button>
          )}
        </p>
      )}
    </div>
  )
}

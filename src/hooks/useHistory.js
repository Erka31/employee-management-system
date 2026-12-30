import { useEffect, useState } from 'react'
import { HISTORY_KEY, loadHistory, saveHistory } from '../lib/storage.js'

// Нэмсэн, зассан, устгасан үйлдлийн түүх. Шинэ нь эхэнд.
export function useHistory() {
  const [history, setHistory] = useState(loadHistory)

  useEffect(() => saveHistory(history), [history])

  // Өөр табд хийсэн үйлдлийг энэ табд харуулна
  useEffect(() => {
    const sync = (event) => {
      if (event.key === HISTORY_KEY) setHistory(loadHistory())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  // action: add | update | delete | restore | import | backup
  const log = (action, text, details = []) =>
    setHistory((list) =>
      [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          at: new Date().toISOString(),
          action,
          text,
          details,
        },
        ...list,
      ].slice(0, 200),
    )

  const clear = () => setHistory([])

  // Нөөцөөс сэргээх, түүнийгээ буцаахад
  const replace = (list) => setHistory(list)

  return { history, log, clear, replace }
}

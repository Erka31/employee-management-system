import Modal from './Modal.jsx'

const ICONS = { add: '+', update: '✎', delete: '−', restore: '↺', import: '⇣', backup: '⟲' }

const formatTime = (iso) => {
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function HistoryDialog({ history, onClear, onClose }) {
  return (
    <Modal title="Өөрчлөлтийн түүх" onClose={onClose}>
      {history.length === 0 ? (
        <p className="delete-text muted">
          Одоогоор өөрчлөлт алга. Ажилтан нэмэх, засах, устгахад энд бүртгэгдэнэ.
        </p>
      ) : (
        <ol className="history">
          {history.map((h) => (
            <li key={h.id} className={`history-${h.action}`}>
              <span className="history-icon" aria-hidden="true">
                {ICONS[h.action] ?? '•'}
              </span>
              <div>
                <p>{h.text}</p>
                {h.details?.length > 0 && (
                  <ul>
                    {h.details.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                )}
                <time dateTime={h.at}>{formatTime(h.at)}</time>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="actions">
        {history.length > 0 && (
          <button type="button" className="button danger-outline" onClick={onClear}>
            Түүх цэвэрлэх
          </button>
        )}
        <button type="button" className="button primary" onClick={onClose} autoFocus>
          Хаах
        </button>
      </div>
    </Modal>
  )
}

import { useEffect, useRef } from 'react'

const DB_ICON =
  'M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3'

// Татах, хэвлэх, нөөцлөх, оруулах, түүх. Файл сонгоход текстийг нь буцаана.
export default function DataMenu({
  canExport,
  onExportCSV,
  onPrint,
  onBackup,
  onRestore,
  onImport,
  onHistory,
}) {
  const menuRef = useRef(null)
  const backupInput = useRef(null)
  const csvInput = useRef(null)

  // Гадна дарахад хаана
  useEffect(() => {
    const close = (event) => {
      if (menuRef.current?.open && !menuRef.current.contains(event.target)) menuRef.current.open = false
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  // Цэсийг хаагаад үйлдлийг хийнэ (event handler дотор дуудагдана)
  function run(action) {
    menuRef.current.open = false
    action()
  }

  async function readFile(event, handler) {
    const file = event.target.files[0]
    event.target.value = '' // ижил файлыг дахин сонгож болохоор
    if (file) handler(await file.text())
  }

  return (
    <details
      className="menu"
      ref={menuRef}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && menuRef.current.open) {
          menuRef.current.open = false
          menuRef.current.querySelector('summary').focus()
        }
      }}
    >
      <summary className="button quiet">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d={DB_ICON} fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
        Өгөгдөл
      </summary>
      <div className="menu-list">
        <button type="button" onClick={() => run(onExportCSV)} disabled={!canExport}>
          Жагсаалтыг CSV-ээр татах
        </button>
        <button type="button" onClick={() => run(onPrint)}>
          Хэвлэх
        </button>
        <hr />
        <button type="button" onClick={() => run(onBackup)}>
          Нөөц хуулбар татах (JSON)
        </button>
        <button type="button" onClick={() => run(() => backupInput.current.click())}>
          Нөөцөөс сэргээх…
        </button>
        <button type="button" onClick={() => run(() => csvInput.current.click())}>
          CSV-ээс ажилтан оруулах…
        </button>
        <hr />
        <button type="button" onClick={() => run(onHistory)}>
          Өөрчлөлтийн түүх
        </button>
      </div>
      <input
        ref={backupInput}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => readFile(event, onRestore)}
      />
      <input
        ref={csvInput}
        type="file"
        accept=".csv,text/csv"
        hidden
        onChange={(event) => readFile(event, onImport)}
      />
    </details>
  )
}

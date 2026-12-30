import Modal from './Modal.jsx'

// Нөөцөөс сэргээх, CSV-ээс оруулахын өмнө юу болохыг харуулж баталгаажуулна
export default function ImportDialog({ pending, onConfirm, onClose }) {
  const { kind } = pending

  if (pending.error) {
    return (
      <Modal title="Файл уншиж чадсангүй" onClose={onClose}>
        <p className="delete-text">{pending.error}</p>
        <div className="actions">
          <button type="button" className="button primary" onClick={onClose} autoFocus>
            Ойлголоо
          </button>
        </div>
      </Modal>
    )
  }

  const backup = kind === 'backup'
  const count = backup ? pending.employees.length : pending.valid.length
  const skipped = backup ? pending.skipped : pending.invalid.length

  return (
    <Modal title={backup ? 'Нөөцөөс сэргээх' : 'CSV-ээс оруулах'} onClose={onClose}>
      <p className="delete-text">
        {backup ? (
          <>
            Одоогийн жагсаалтыг файлд байгаа <strong>{count} ажилтнаар</strong> солино. Сэргээсний дараа
            хэдэн секундын дотор «Буцаах» дарж өмнөх байдалд нь оруулж болно.
          </>
        ) : (
          <>
            Жагсаалтад <strong>{count} ажилтан</strong> нэмэгдэнэ.
          </>
        )}
      </p>
      {!backup && (pending.newPositions.length > 0 || pending.newDepartments.length > 0) && (
        <div className="import-new">
          {pending.newPositions.length > 0 && (
            <p>
              Шинэ албан тушаал: <strong>{pending.newPositions.join(', ')}</strong>
            </p>
          )}
          {pending.newDepartments.length > 0 && (
            <p>
              Шинэ хэлтэс: <strong>{pending.newDepartments.join(', ')}</strong>
            </p>
          )}
          <p className="muted">Бичлэгийн алдаатай нэр байвал болиод файлаа засна уу.</p>
        </div>
      )}
      {skipped > 0 && (
        <div className="import-skipped">
          <p>
            {skipped} мөр алдаатай тул алгасна{backup ? '.' : ':'}
          </p>
          {!backup && (
            <ul>
              {pending.invalid.map((r) => (
                <li key={r.row}>
                  {r.row}-р мөр{r.name && ` (${r.name})`}: {r.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="actions">
        <button type="button" className="button" onClick={onClose} autoFocus>
          Болих
        </button>
        <button
          type="button"
          className={backup ? 'button danger' : 'button primary'}
          onClick={onConfirm}
          disabled={count === 0}
        >
          {backup ? 'Солих' : `${count} ажилтан нэмэх`}
        </button>
      </div>
    </Modal>
  )
}

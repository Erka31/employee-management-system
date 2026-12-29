import Modal from './Modal.jsx'

// Нэг эсвэл олон ажилтныг устгахыг баталгаажуулна
export default function DeleteDialog({ employees, onConfirm, onClose }) {
  const [first] = employees
  const many = employees.length > 1
  return (
    <Modal title={many ? `${employees.length} ажилтан устгах` : 'Ажилтан устгах'} onClose={onClose}>
      {many ? (
        <>
          <p className="delete-text">Дараах ажилтнууд бүртгэлээс устна:</p>
          <ul className="delete-list">
            {employees.map((e) => (
              <li key={e.id}>
                {e.lastName} <strong>{e.firstName}</strong> ({e.position})
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="delete-text">
          <strong>
            {first.lastName} {first.firstName}
          </strong>{' '}
          ({first.position}) бүртгэлээс устна.
        </p>
      )}
      <p className="delete-text muted">Устгасны дараа хэдэн секундын дотор буцаах боломжтой.</p>
      <div className="actions">
        <button type="button" className="button" onClick={onClose} autoFocus>
          Болих
        </button>
        <button type="button" className="button danger" onClick={onConfirm}>
          Устгах
        </button>
      </div>
    </Modal>
  )
}

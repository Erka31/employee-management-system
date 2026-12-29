import Modal from './Modal.jsx'

export default function DeleteDialog({ employee, onConfirm, onClose }) {
  return (
    <Modal title="Ажилтан устгах" onClose={onClose}>
      <p className="delete-text">
        <strong>
          {employee.lastName} {employee.firstName}
        </strong>{' '}
        ({employee.position}) бүртгэлээс устна. Устгасны дараа хэдэн секундын дотор буцаах боломжтой.
      </p>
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

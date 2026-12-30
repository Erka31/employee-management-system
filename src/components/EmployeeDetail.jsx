import Modal from './Modal.jsx'
import { STATUSES, formatDate, formatPhone, formatSalary, formatTenure, localDate } from '../lib/employee.js'

export default function EmployeeDetail({ employee: e, hues, onEdit, onDelete, onClose }) {
  const hue = { '--hue': hues[e.position] }
  return (
    <Modal title={`${e.lastName} ${e.firstName}`} onClose={onClose}>
      <div className="detail-head">
        <span className="avatar large" style={hue} aria-hidden="true">
          {e.lastName[0]}
          {e.firstName[0]}
        </span>
        <div>
          <span className="pill" style={hue}>
            {e.position}
          </span>
          {e.department && <small>{e.department} хэлтэс</small>}
        </div>
      </div>
      <dl className="detail">
        <div>
          <dt>Утас</dt>
          <dd>
            <a href={`tel:${e.phone}`}>{formatPhone(e.phone)}</a>
          </dd>
        </div>
        <div>
          <dt>Имэйл</dt>
          <dd>
            <a href={`mailto:${e.email}`}>{e.email}</a>
          </dd>
        </div>
        <div>
          <dt>Ажилд орсон</dt>
          <dd>{formatDate(e.hireDate)}</dd>
        </div>
        <div>
          <dt>Ажилласан хугацаа</dt>
          <dd>{formatTenure(e.hireDate, e.endDate ? localDate(e.endDate) : new Date())}</dd>
        </div>
        <div>
          <dt>Цалин</dt>
          <dd>{formatSalary(e.salary)}</dd>
        </div>
        <div>
          <dt>Төлөв</dt>
          <dd>
            <span className={`status status-${e.status ?? 'active'}`}>{STATUSES[e.status ?? 'active']}</span>
            {e.endDate && <small>{formatDate(e.endDate)}-нд гарсан</small>}
          </dd>
        </div>
      </dl>
      <div className="actions">
        <button type="button" className="button danger-outline" onClick={onDelete}>
          Устгах
        </button>
        <button type="button" className="button" onClick={onClose}>
          Хаах
        </button>
        <button type="button" className="button primary" onClick={onEdit} autoFocus>
          Засах
        </button>
      </div>
    </Modal>
  )
}

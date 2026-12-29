import { SORTS, formatDate, formatPhone, formatSalary, positionHue } from '../lib/employee.js'

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const PENCIL = 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4'
const TRASH = 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'

export default function EmployeeTable({ employees, sort, onSort, onEdit, onDelete }) {
  const sortable = (key, className) => {
    const active = sort.key === key
    return (
      <th
        scope="col"
        className={className}
        aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
      >
        <button type="button" className="sort" onClick={() => onSort(key)}>
          {SORTS[key].label}
          <span className="arrow" aria-hidden="true">
            {active ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'}
          </span>
        </button>
      </th>
    )
  }

  return (
    <table>
      <thead>
        <tr>
          {sortable('name')}
          {sortable('position')}
          <th scope="col">Холбоо барих</th>
          {sortable('hireDate')}
          {sortable('salary', 'number')}
          <th scope="col">
            <span className="sr-only">Үйлдэл</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {employees.map((e) => {
          const name = `${e.lastName} ${e.firstName}`
          const hue = { '--hue': positionHue(e.position) }
          return (
            <tr key={e.id}>
              <th scope="row">
                <div className="person">
                  <span className="avatar" style={hue} aria-hidden="true">
                    {e.lastName[0]}
                    {e.firstName[0]}
                  </span>
                  <span>
                    <span className="last-name">{e.lastName}</span> {e.firstName}
                  </span>
                </div>
              </th>
              <td>
                <span className="pill" style={hue}>
                  {e.position}
                </span>
                {e.department && <small>{e.department}</small>}
              </td>
              <td>
                <a href={`tel:${e.phone}`}>{formatPhone(e.phone)}</a>
                <small>
                  <a href={`mailto:${e.email}`}>{e.email}</a>
                </small>
              </td>
              <td data-label="Ажилд орсон">{formatDate(e.hireDate)}</td>
              <td data-label="Цалин" className="number">{formatSalary(e.salary)}</td>
              <td className="row-actions">
                <button type="button" onClick={() => onEdit(e)} aria-label={`${name}: засах`} title="Засах">
                  <Icon d={PENCIL} />
                  <span className="mobile-label">Засах</span>
                </button>
                <button
                  type="button"
                  className="remove"
                  onClick={() => onDelete(e)}
                  aria-label={`${name}: устгах`}
                  title="Устгах"
                >
                  <Icon d={TRASH} />
                  <span className="mobile-label">Устгах</span>
                </button>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

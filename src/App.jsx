import { useEffect, useState } from 'react'
import DeleteDialog from './components/DeleteDialog.jsx'
import EmployeeForm from './components/EmployeeForm.jsx'
import EmployeeTable from './components/EmployeeTable.jsx'
import PositionFilter from './components/PositionFilter.jsx'
import Stats from './components/Stats.jsx'
import { useEmployees } from './hooks/useEmployees.js'
import { SORTS, countPositions, filterEmployees } from './lib/employee.js'

export default function App() {
  const { employees, saved, addEmployee, updateEmployee, deleteEmployee, restoreEmployee } =
    useEmployees()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const [sort, setSort] = useState({ key: 'name', dir: 'asc' })
  const [form, setForm] = useState(null) // null | { employee?: засах ажилтан }
  const [deleting, setDeleting] = useState(null)
  const [message, setMessage] = useState('')
  const [removed, setRemoved] = useState(null) // сүүлд устгасан ажилтан, буцаах товчинд

  const positions = countPositions(employees)
  // Сонгосон тушаалын сүүлчийн ажилтныг устгавал "Бүх ажилтан" руу буцна
  const position = positions.some((p) => p.name === selected) ? selected : ''
  const visible = filterEmployees(employees, { query, position, sort })

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(
      () => {
        setMessage('')
        setRemoved(null)
      },
      removed ? 8000 : 4000,
    )
    return () => clearTimeout(timer)
  }, [message, removed])

  // Ижил баганыг дахин дарвал чиглэл солино
  function handleSort(key) {
    setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))
  }

  function clearFilters() {
    setQuery('')
    setSelected('')
  }

  function handleSave(data) {
    setRemoved(null)
    if (form.employee) {
      updateEmployee(form.employee.id, data)
      setMessage(`${data.firstName}: мэдээллийг хадгаллаа`)
    } else {
      addEmployee(data)
      clearFilters() // шинэ ажилтан жагсаалтад заавал харагдана
      setMessage(`${data.firstName}: бүртгэлд нэмлээ`)
    }
    setForm(null)
  }

  function handleDelete() {
    deleteEmployee(deleting.id)
    setMessage(`${deleting.firstName}: бүртгэлээс устгалаа`)
    setRemoved(deleting)
    setDeleting(null)
  }

  function handleUndo() {
    restoreEmployee(removed)
    setMessage(`${removed.firstName}: бүртгэлд буцааж нэмлээ`)
    setRemoved(null)
  }

  return (
    <div className="layout">
      <aside>
        <h1>Ажилтны бүртгэл</h1>
        <PositionFilter
          positions={positions}
          total={employees.length}
          selected={position}
          onSelect={setSelected}
        />
      </aside>

      <main>
        <div className="toolbar">
          <input
            type="search"
            aria-label="Нэрээр хайх"
            placeholder="Нэрээр хайх"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button type="button" className="button primary" onClick={() => setForm({})}>
            Ажилтан нэмэх
          </button>
        </div>

        {!saved && (
          <p className="warning" role="alert">
            Өөрчлөлт хадгалагдсангүй. Браузерын санах ой дүүрсэн эсвэл хаалттай байна. Хуудсыг
            хаавал сүүлийн өөрчлөлт алга болно.
          </p>
        )}

        <div className="list-head">
          <h2>{position || 'Бүх ажилтан'}</h2>
          <label className="sort-select">
            Эрэмбэ
            <select
              value={`${sort.key}:${sort.dir}`}
              onChange={(event) => {
                const [key, dir] = event.target.value.split(':')
                setSort({ key, dir })
              }}
            >
              {Object.entries(SORTS).flatMap(([key, { label }]) => [
                <option key={`${key}:asc`} value={`${key}:asc`}>{label} ↑</option>,
                <option key={`${key}:desc`} value={`${key}:desc`}>{label} ↓</option>,
              ])}
            </select>
          </label>
        </div>

        <Stats employees={visible} />

        {visible.length > 0 ? (
          <EmployeeTable
            employees={visible}
            sort={sort}
            onSort={handleSort}
            onEdit={(employee) => setForm({ employee })}
            onDelete={setDeleting}
          />
        ) : (
          <div className="empty">
            {employees.length === 0 ? (
              <>
                <p>Бүртгэл хоосон байна. Эхний ажилтнаа нэмээрэй.</p>
                <button type="button" className="button" onClick={() => setForm({})}>
                  Ажилтан нэмэх
                </button>
              </>
            ) : (
              <>
                <p>Хайлтад тохирох ажилтан алга. Нэрээ шалгах эсвэл шүүлтээ цэвэрлэнэ үү.</p>
                <button type="button" className="button" onClick={clearFilters}>
                  Шүүлт цэвэрлэх
                </button>
              </>
            )}
          </div>
        )}
      </main>

      {form && (
        <EmployeeForm
          employee={form.employee}
          employees={employees}
          positions={positions.map((p) => p.name)}
          onSave={handleSave}
          onClose={() => setForm(null)}
        />
      )}
      {deleting && (
        <DeleteDialog
          employee={deleting}
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}

      <div className="toast" role="status">
        {message && (
          <p>
            {message}
            {removed && (
              <button type="button" onClick={handleUndo}>
                Буцаах
              </button>
            )}
          </p>
        )}
      </div>
    </div>
  )
}

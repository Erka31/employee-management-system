import { useEffect, useState } from 'react'
import DeleteDialog from './components/DeleteDialog.jsx'
import EmployeeDetail from './components/EmployeeDetail.jsx'
import EmployeeForm from './components/EmployeeForm.jsx'
import EmployeeTable from './components/EmployeeTable.jsx'
import Pagination from './components/Pagination.jsx'
import PositionFilter from './components/PositionFilter.jsx'
import Stats from './components/Stats.jsx'
import { useEmployees } from './hooks/useEmployees.js'
import { SORTS, countPositions, filterEmployees, inputFilters, today, toCSV } from './lib/employee.js'

const PAGE_SIZE = 10
const THEME_KEY = 'ems.theme'

function downloadCSV(employees) {
  const url = URL.createObjectURL(new Blob([toCSV(employees)], { type: 'text/csv;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: `ajiltan-${today()}.csv` })
  link.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  const { employees, saved, addEmployee, updateEmployee, deleteEmployees, restoreEmployees } =
    useEmployees()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [minSalary, setMinSalary] = useState('')
  const [maxSalary, setMaxSalary] = useState('')
  const [sort, setSort] = useState({ key: 'name', dir: 'asc' })
  const [page, setPage] = useState(1)
  const [checked, setChecked] = useState(() => new Set())
  const [form, setForm] = useState(null) // null | { employee?: засах ажилтан }
  const [viewingId, setViewingId] = useState(null)
  const [deleting, setDeleting] = useState(null) // устгах гэж буй ажилтнуудын жагсаалт
  const [message, setMessage] = useState('')
  const [removed, setRemoved] = useState(null) // сүүлд устгасан ажилтнууд, буцаах товчинд
  // index.html дахь скрипт эхний утгыг тавьсан
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')

  const positions = countPositions(employees)
  const departments = [...new Set(employees.map((e) => e.department).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'mn'),
  )
  // Сонгосон тушаал, хэлтсийн сүүлчийн ажилтныг устгавал "бүгд" рүү буцна
  const position = positions.some((p) => p.name === selected) ? selected : ''
  const department = departments.includes(selectedDepartment) ? selectedDepartment : ''
  const visible = filterEmployees(employees, { query, position, department, minSalary, maxSalary, sort })

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageIds = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((e) => e.id)
  const checkedVisible = visible.filter((e) => checked.has(e.id))
  const viewing = employees.find((e) => e.id === viewingId)
  const filtered = query || position || department || minSalary || maxSalary

  // Шүүлт, эрэмбэ өөрчлөгдөхөд эхний хуудас руу
  useEffect(() => setPage(1), [query, position, department, minSalary, maxSalary, sort])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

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

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      // хадгалж чадахгүй бол зөвхөн энэ удаад солигдоно
    }
  }

  // Ижил баганыг дахин дарвал чиглэл солино
  function handleSort(key) {
    setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))
  }

  function clearFilters() {
    setQuery('')
    setSelected('')
    setSelectedDepartment('')
    setMinSalary('')
    setMaxSalary('')
  }

  function toggleChecked(id) {
    setChecked((set) => {
      const next = new Set(set)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  function checkPage(on) {
    setChecked((set) => {
      const next = new Set(set)
      for (const id of pageIds) on ? next.add(id) : next.delete(id)
      return next
    })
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
    const ids = deleting.map((e) => e.id)
    deleteEmployees(ids)
    setChecked((set) => new Set([...set].filter((id) => !ids.includes(id))))
    setMessage(
      deleting.length > 1
        ? `${deleting.length} ажилтныг бүртгэлээс устгалаа`
        : `${deleting[0].firstName}: бүртгэлээс устгалаа`,
    )
    setRemoved(deleting)
    setDeleting(null)
    setViewingId(null)
  }

  function handleUndo() {
    restoreEmployees(removed)
    setMessage(
      removed.length > 1
        ? `${removed.length} ажилтныг буцааж нэмлээ`
        : `${removed[0].firstName}: бүртгэлд буцааж нэмлээ`,
    )
    setRemoved(null)
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          <h1>Ажилтны бүртгэл</h1>
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Цайвар горим руу шилжих' : 'Харанхуй горим руу шилжих'}
            title={theme === 'dark' ? 'Цайвар горим' : 'Харанхуй горим'}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              {theme === 'dark' ? (
                <path
                  d="M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </button>
        </div>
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

        <div className="filters">
          <label>
            Хэлтэс
            <select value={department} onChange={(event) => setSelectedDepartment(event.target.value)}>
              <option value="">Бүх хэлтэс</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="salary-range">
            <legend>Цалин, ₮</legend>
            <input
              inputMode="numeric"
              aria-label="Цалингийн доод хэмжээ"
              placeholder="Доод"
              value={minSalary}
              onChange={(event) => setMinSalary(inputFilters.salary(event.target.value))}
            />
            <span aria-hidden="true">–</span>
            <input
              inputMode="numeric"
              aria-label="Цалингийн дээд хэмжээ"
              placeholder="Дээд"
              value={maxSalary}
              onChange={(event) => setMaxSalary(inputFilters.salary(event.target.value))}
            />
          </fieldset>
          {filtered && (
            <button type="button" className="link-button" onClick={clearFilters}>
              Шүүлт цэвэрлэх
            </button>
          )}
          <div className="export">
            <button
              type="button"
              className="button"
              onClick={() => downloadCSV(visible)}
              disabled={visible.length === 0}
            >
              CSV татах
            </button>
            <button type="button" className="button" onClick={() => window.print()}>
              Хэвлэх
            </button>
          </div>
        </div>

        {!saved && (
          <p className="warning" role="alert">
            Өөрчлөлт хадгалагдсангүй. Браузерын санах ой дүүрсэн эсвэл хаалттай байна. Хуудсыг
            хаавал сүүлийн өөрчлөлт алга болно.
          </p>
        )}

        <div className="list-head">
          <h2>{[position || 'Бүх ажилтан', department].filter(Boolean).join(', ')}</h2>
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
                <option key={`${key}:asc`} value={`${key}:asc`}>
                  {label} ↑
                </option>,
                <option key={`${key}:desc`} value={`${key}:desc`}>
                  {label} ↓
                </option>,
              ])}
            </select>
          </label>
        </div>

        <Stats employees={visible} />

        {checkedVisible.length > 0 && (
          <div className="bulk" role="region" aria-label="Сонгосон ажилтнууд">
            <p>{checkedVisible.length} ажилтан сонгосон</p>
            <button type="button" className="link-button" onClick={() => setChecked(new Set())}>
              Сонголт цуцлах
            </button>
            <button type="button" className="button danger" onClick={() => setDeleting(checkedVisible)}>
              Сонгосныг устгах
            </button>
          </div>
        )}

        {visible.length > 0 ? (
          <>
            <EmployeeTable
              employees={visible}
              pageIds={pageIds}
              checked={checked}
              onCheck={toggleChecked}
              onCheckPage={checkPage}
              sort={sort}
              onSort={handleSort}
              onView={(employee) => setViewingId(employee.id)}
              onEdit={(employee) => setForm({ employee })}
              onDelete={(employee) => setDeleting([employee])}
            />
            <Pagination
              page={currentPage}
              pageCount={pageCount}
              total={visible.length}
              pageSize={PAGE_SIZE}
              onPage={setPage}
            />
          </>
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

      {viewing && !form && !deleting && (
        <EmployeeDetail
          employee={viewing}
          onEdit={() => {
            setForm({ employee: viewing })
            setViewingId(null)
          }}
          onDelete={() => setDeleting([viewing])}
          onClose={() => setViewingId(null)}
        />
      )}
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
          employees={deleting}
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

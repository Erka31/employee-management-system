import { useEffect, useRef, useState } from 'react'
import DeleteDialog from './components/DeleteDialog.jsx'
import DepartmentChart from './components/DepartmentChart.jsx'
import EmployeeDetail from './components/EmployeeDetail.jsx'
import EmployeeForm from './components/EmployeeForm.jsx'
import EmployeeTable from './components/EmployeeTable.jsx'
import HistoryDialog from './components/HistoryDialog.jsx'
import ImportDialog from './components/ImportDialog.jsx'
import Pagination from './components/Pagination.jsx'
import PositionFilter from './components/PositionFilter.jsx'
import Stats from './components/Stats.jsx'
import { useEmployees } from './hooks/useEmployees.js'
import { useHistory } from './hooks/useHistory.js'
import {
  SORTS,
  STATUSES,
  assignHues,
  countPositions,
  describeChanges,
  filterEmployees,
  importCSV,
  inputFilters,
  today,
  toCSV,
} from './lib/employee.js'
import { backupJSON, parseBackup } from './lib/storage.js'

const PAGE_SIZE = 10
// 2500000 → 2,500,000; хадгалах утга нь цифр хэвээр
const withCommas = (digits) => digits.replace(/\B(?=(\d{3})+$)/g, ',')
const THEME_KEY = 'ems.theme'

function download(content, filename, type) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  URL.revokeObjectURL(url)
}

const fullName = (e) => `${e.lastName} ${e.firstName}`

export default function App() {
  const {
    employees,
    saved,
    addEmployee,
    addEmployees,
    replaceEmployees,
    updateEmployee,
    deleteEmployees,
    restoreEmployees,
  } = useEmployees()
  const { history, log, clear: clearHistory } = useHistory()
  const [selectedStatus, setSelectedStatus] = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const [pending, setPending] = useState(null) // оруулах гэж буй файлын үр дүн
  const menuRef = useRef(null)
  const backupInput = useRef(null)
  const csvInput = useRef(null)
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
  const hues = assignHues(positions.map((p) => p.name))
  const departments = [...new Set(employees.map((e) => e.department).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'mn'),
  )
  // Сонгосон тушаал, хэлтсийн сүүлчийн ажилтныг устгавал "бүгд" рүү буцна
  const position = positions.some((p) => p.name === selected) ? selected : ''
  const department = departments.includes(selectedDepartment) ? selectedDepartment : ''
  const visible = filterEmployees(employees, {
    query,
    position,
    department,
    status: selectedStatus,
    minSalary,
    maxSalary,
    sort,
  })

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageIds = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((e) => e.id)
  const checkedVisible = visible.filter((e) => checked.has(e.id))
  const viewing = employees.find((e) => e.id === viewingId)
  const filtered = query || position || department || selectedStatus || minSalary || maxSalary

  // Шүүлт, эрэмбэ өөрчлөгдөхөд эхний хуудас руу
  useEffect(() => setPage(1), [query, position, department, selectedStatus, minSalary, maxSalary, sort])

  // Өгөгдлийн цэсийг гадна дарахад хаана
  useEffect(() => {
    const close = (event) => {
      if (menuRef.current?.open && !menuRef.current.contains(event.target)) menuRef.current.open = false
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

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
    setSelectedStatus('')
    setMinSalary('')
    setMaxSalary('')
  }

  function runMenu(action) {
    menuRef.current.open = false
    action()
  }

  function downloadBackup() {
    download(backupJSON(employees), `ajiltan-noots-${today()}.json`, 'application/json')
  }

  async function readFile(event, kind) {
    const file = event.target.files[0]
    event.target.value = '' // ижил файлыг дахин сонгож болохоор
    if (!file) return
    const text = await file.text()
    if (kind === 'backup') setPending({ kind, ...parseBackup(text) })
    else {
      const result = importCSV(text, employees)
      setPending(result.error ? { kind, error: result.error } : { kind, ...result })
    }
  }

  function handleImport() {
    setRemoved(null)
    setChecked(new Set())
    if (pending.kind === 'backup') {
      replaceEmployees(pending.employees)
      clearFilters()
      log('backup', `Нөөцөөс сэргээлээ: ${pending.employees.length} ажилтан`)
      setMessage(`Нөөцөөс ${pending.employees.length} ажилтныг сэргээлээ`)
    } else {
      addEmployees(pending.valid)
      clearFilters()
      log('import', `CSV-ээс ${pending.valid.length} ажилтан нэмлээ`, pending.valid.map(fullName))
      setMessage(`CSV-ээс ${pending.valid.length} ажилтан нэмлээ`)
    }
    setPending(null)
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
      const changes = describeChanges(form.employee, data)
      if (changes.length) log('update', `${fullName(data)}: мэдээлэл засагдлаа`, changes)
      setMessage(`${data.firstName}: мэдээллийг хадгаллаа`)
    } else {
      addEmployee(data)
      log('add', `${fullName(data)} бүртгэлд нэмэгдлээ`, [`${data.position}${data.department ? `, ${data.department}` : ''}`])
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
    log(
      'delete',
      deleting.length > 1 ? `${deleting.length} ажилтан устгагдлаа` : `${fullName(deleting[0])} устгагдлаа`,
      deleting.length > 1 ? deleting.map(fullName) : [],
    )
    setRemoved(deleting)
    setDeleting(null)
    setViewingId(null)
  }

  function handleUndo() {
    restoreEmployees(removed)
    log(
      'restore',
      removed.length > 1 ? `${removed.length} ажилтныг буцааж сэргээлээ` : `${fullName(removed[0])} буцааж сэргээгдлээ`,
      removed.length > 1 ? removed.map(fullName) : [],
    )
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
          hues={hues}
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
          <div className="export">
            <button
              type="button"
              className="button quiet"
              onClick={() => download(toCSV(visible), `ajiltan-${today()}.csv`, 'text/csv;charset=utf-8')}
              disabled={visible.length === 0}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              CSV татах
            </button>
            <button type="button" className="button quiet" onClick={() => window.print()}>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M7 14h10v6H7z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
              Хэвлэх
            </button>
            <details className="menu" ref={menuRef}>
              <summary className="button quiet">
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path d="M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" fill="none" stroke="currentColor" strokeWidth="1.8" />
                </svg>
                Өгөгдөл
              </summary>
              <div className="menu-list">
                <button type="button" onClick={() => runMenu(downloadBackup)}>
                  Нөөц хуулбар татах (JSON)
                </button>
                <button type="button" onClick={() => runMenu(() => backupInput.current.click())}>
                  Нөөцөөс сэргээх…
                </button>
                <button type="button" onClick={() => runMenu(() => csvInput.current.click())}>
                  CSV-ээс ажилтан оруулах…
                </button>
                <button type="button" onClick={() => runMenu(() => setShowHistory(true))}>
                  Өөрчлөлтийн түүх
                </button>
              </div>
            </details>
            <input ref={backupInput} type="file" accept=".json,application/json" hidden onChange={(e) => readFile(e, 'backup')} />
            <input ref={csvInput} type="file" accept=".csv,text/csv" hidden onChange={(e) => readFile(e, 'csv')} />
          </div>
          <button type="button" className="button primary" onClick={() => setForm({})}>
            Ажилтан нэмэх
          </button>
        </div>

        <div className="filters">
          <label className="control">
            <span>Хэлтэс</span>
            <select aria-label="Хэлтсээр шүүх" value={department} onChange={(event) => setSelectedDepartment(event.target.value)}>
              <option value="">Бүгд</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <div className="control salary-range" role="group" aria-labelledby="salary-label">
            <span id="salary-label">Цалин, ₮</span>
            <input
              inputMode="numeric"
              aria-label="Цалингийн доод хэмжээ"
              placeholder="доод"
              value={withCommas(minSalary)}
              onChange={(event) => setMinSalary(inputFilters.salary(event.target.value))}
            />
            <span aria-hidden="true">–</span>
            <input
              inputMode="numeric"
              aria-label="Цалингийн дээд хэмжээ"
              placeholder="дээд"
              value={withCommas(maxSalary)}
              onChange={(event) => setMaxSalary(inputFilters.salary(event.target.value))}
            />
          </div>
          <label className="control">
            <span>Төлөв</span>
            <select aria-label="Төлөвөөр шүүх" value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)}>
              <option value="">Бүгд</option>
              {Object.entries(STATUSES).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {filtered && (
            <button type="button" className="link-button" onClick={clearFilters}>
              Шүүлт цэвэрлэх
            </button>
          )}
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
        <DepartmentChart employees={visible} />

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
              hues={hues}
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
          hues={hues}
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
      {showHistory && (
        <HistoryDialog
          history={history}
          onClear={() => clearHistory()}
          onClose={() => setShowHistory(false)}
        />
      )}
      {pending && <ImportDialog pending={pending} onConfirm={handleImport} onClose={() => setPending(null)} />}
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

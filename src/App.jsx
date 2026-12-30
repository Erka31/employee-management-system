import { useCallback, useEffect, useRef, useState } from 'react'
import DataMenu from './components/DataMenu.jsx'
import DeleteDialog from './components/DeleteDialog.jsx'
import DepartmentChart from './components/DepartmentChart.jsx'
import EmployeeDetail from './components/EmployeeDetail.jsx'
import EmployeeForm from './components/EmployeeForm.jsx'
import EmployeeTable from './components/EmployeeTable.jsx'
import Filters from './components/Filters.jsx'
import HistoryDialog from './components/HistoryDialog.jsx'
import ImportDialog from './components/ImportDialog.jsx'
import Pagination from './components/Pagination.jsx'
import PositionFilter from './components/PositionFilter.jsx'
import Stats from './components/Stats.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import Toast from './components/Toast.jsx'
import { conflicts, createId, useEmployees } from './hooks/useEmployees.js'
import { useFilters } from './hooks/useFilters.js'
import { useHistory } from './hooks/useHistory.js'
import { usePositionHues } from './hooks/usePositionHues.js'
import { useTheme } from './hooks/useTheme.js'
import { download } from './lib/download.js'
import { SORTS, countPositions, describeChanges, filterEmployees, importCSV, today, toCSV } from './lib/employee.js'
import { backupJSON, parseBackup } from './lib/storage.js'

const PAGE_SIZE = 10

const fullName = (e) => `${e.lastName} ${e.firstName}`
const plural = (list, many, one) => (list.length > 1 ? many : one)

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
  const { history, log, clear: clearHistory, replace: replaceHistory } = useHistory()
  const { theme, toggleTheme } = useTheme()
  const [page, setPage] = useState(1)
  const { filters, set: setFilter, sort, setSort, toggleSort, clear: clearFilters, active } = useFilters(() =>
    setPage(1),
  )
  const [checked, setChecked] = useState(() => new Set())
  const [form, setForm] = useState(null) // null | { employee?: засах ажилтан }
  const [viewingId, setViewingId] = useState(null)
  const [deleting, setDeleting] = useState(null) // устгах гэж буй ажилтнуудын жагсаалт
  const [pending, setPending] = useState(null) // оруулах гэж буй файлын үр дүн
  const [showHistory, setShowHistory] = useState(false)
  // { text, undo? }: undo нь "Буцаах" дарахад ажиллах функц
  const [notice, setNotice] = useState(null)
  const dismiss = useCallback(() => setNotice(null), [])
  // "Буцаах" хэдэн секундын дараа дарагдана: тэр үеийн жагсаалтыг энэ ref-ээс уншина
  const latest = useRef(employees)
  useEffect(() => {
    latest.current = employees
  }, [employees])

  const positions = countPositions(employees)
  const hues = usePositionHues(positions.map((p) => p.name))
  const departments = [...new Set(employees.map((e) => e.department).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'mn'),
  )
  // Сонгосон тушаал, хэлтсийн сүүлчийн ажилтныг устгавал "бүгд" рүү буцна
  const position = positions.some((p) => p.name === filters.position) ? filters.position : ''
  const department = departments.includes(filters.department) ? filters.department : ''
  const visible = filterEmployees(employees, { ...filters, position, department, sort })

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageIds = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((e) => e.id)
  const checkedVisible = visible.filter((e) => checked.has(e.id))
  const viewing = employees.find((e) => e.id === viewingId)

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
    if (form.employee) {
      updateEmployee(form.employee.id, data)
      const changes = describeChanges(form.employee, data)
      if (changes.length) log('update', `${fullName(data)}: мэдээлэл засагдлаа`, changes)
      setNotice({ text: `${data.firstName}: мэдээллийг хадгаллаа` })
    } else {
      addEmployee(data)
      log('add', `${fullName(data)} бүртгэлд нэмэгдлээ`, [[data.position, data.department].filter(Boolean).join(', ')])
      clearFilters() // шинэ ажилтан жагсаалтад заавал харагдана
      setNotice({ text: `${data.firstName}: бүртгэлд нэмлээ` })
    }
    setForm(null)
  }

  function handleDelete() {
    const removed = deleting
    const ids = removed.map((e) => e.id)
    deleteEmployees(ids)
    setChecked((set) => new Set([...set].filter((id) => !ids.includes(id))))
    log(
      'delete',
      plural(removed, `${removed.length} ажилтан устгагдлаа`, `${fullName(removed[0])} устгагдлаа`),
      plural(removed, removed.map(fullName), []),
    )
    setNotice({
      text: plural(removed, `${removed.length} ажилтныг бүртгэлээс устгалаа`, `${removed[0].firstName}: бүртгэлээс устгалаа`),
      undo: () => undoDelete(removed),
    })
    setDeleting(null)
    setViewingId(null)
  }

  // Энэ хооронд ижил имэйл, утастай ажилтан нэмэгдсэн бол тэрийг сэргээхгүй
  function undoDelete(removed) {
    const restorable = removed.filter((r) => !conflicts(r, latest.current))
    restoreEmployees(removed)
    const skipped = removed.length - restorable.length
    if (restorable.length) {
      log('restore', plural(restorable, `${restorable.length} ажилтныг буцааж сэргээлээ`, `${fullName(restorable[0])} буцааж сэргээгдлээ`), plural(restorable, restorable.map(fullName), []))
    }
    setNotice({
      text:
        `${restorable.length} ажилтныг буцааж нэмлээ` +
        (skipped ? `. ${skipped} нь ижил имэйл эсвэл утастай ажилтан бүртгэгдсэн тул сэргээгдсэнгүй` : ''),
    })
  }

  function readBackup(text) {
    setPending({ kind: 'backup', ...parseBackup(text) })
  }

  function readCSV(text) {
    const result = importCSV(text, employees)
    setPending(result.error ? { kind: 'csv', error: result.error } : { kind: 'csv', ...result })
  }

  function handleImport() {
    setChecked(new Set())
    clearFilters()
    if (pending.kind === 'backup') {
      const before = { employees, history }
      replaceEmployees(pending.employees)
      if (pending.history) replaceHistory(pending.history)
      log('backup', `Нөөцөөс сэргээлээ: ${pending.employees.length} ажилтан`)
      setNotice({
        text: `Нөөцөөс ${pending.employees.length} ажилтныг сэргээлээ`,
        undo: () => {
          replaceEmployees(before.employees)
          replaceHistory(before.history)
          setNotice({ text: 'Сэргээхээс өмнөх байдалд буцлаа' })
        },
      })
    } else {
      const added = pending.valid.map((e) => ({ ...e, id: createId() }))
      addEmployees(added)
      log('import', `CSV-ээс ${added.length} ажилтан нэмлээ`, added.map(fullName))
      setNotice({
        text: `CSV-ээс ${added.length} ажилтан нэмлээ`,
        undo: () => {
          deleteEmployees(added.map((e) => e.id))
          log('delete', `CSV-ээс нэмсэн ${added.length} ажилтныг буцаалаа`, added.map(fullName))
          setNotice({ text: 'CSV-ээс нэмсэн ажилтнуудыг хаслаа' })
        },
      })
    }
    setPending(null)
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          <h1>Ажилтны бүртгэл</h1>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
        <PositionFilter
          positions={positions}
          hues={hues}
          total={employees.length}
          selected={position}
          onSelect={(name) => setFilter('position', name)}
        />
      </aside>

      <main>
        <div className="toolbar">
          <input
            type="search"
            aria-label="Нэр, утас, имэйлээр хайх"
            placeholder="Нэр, утас, имэйлээр хайх"
            value={filters.query}
            onChange={(event) => setFilter('query', event.target.value)}
          />
          <DataMenu
            canExport={visible.length > 0}
            onExportCSV={() => download(toCSV(visible), `ajiltan-${today()}.csv`, 'text/csv;charset=utf-8')}
            onPrint={() => window.print()}
            onBackup={() => download(backupJSON(employees, history), `ajiltan-noots-${today()}.json`, 'application/json')}
            onRestore={readBackup}
            onImport={readCSV}
            onHistory={() => setShowHistory(true)}
          />
          <button type="button" className="button primary" onClick={() => setForm({})}>
            Ажилтан нэмэх
          </button>
        </div>

        <Filters
          filters={{ ...filters, department }}
          departments={departments}
          active={active}
          onSet={setFilter}
          onClear={clearFilters}
        />

        {!saved && (
          <p className="warning" role="alert">
            Өөрчлөлт хадгалагдсангүй. Браузерын санах ой дүүрсэн эсвэл хаалттай байна. «Өгөгдөл» цэснээс нөөц
            хуулбараа татаж аваарай, эс бөгөөс хуудсыг хаахад сүүлийн өөрчлөлт алга болно.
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
              onSort={toggleSort}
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
                <p>Хайлтад тохирох ажилтан алга. Хайсан үгээ шалгах эсвэл шүүлтээ цэвэрлэнэ үү.</p>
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
        <HistoryDialog history={history} onClear={clearHistory} onClose={() => setShowHistory(false)} />
      )}
      {pending && <ImportDialog pending={pending} onConfirm={handleImport} onClose={() => setPending(null)} />}
      {deleting && (
        <DeleteDialog employees={deleting} onConfirm={handleDelete} onClose={() => setDeleting(null)} />
      )}

      <Toast notice={notice} onUndo={() => notice.undo()} onDone={dismiss} />
    </div>
  )
}

import { seedEmployees } from '../data/seed.js'
import { STATUSES } from './employee.js'

export const STORAGE_KEY = 'ems.employees'
export const HISTORY_KEY = 'ems.history'
const HISTORY_LIMIT = 200

const REQUIRED = ['id', 'lastName', 'firstName', 'position', 'phone', 'email', 'hireDate']
const isEmployee = (e) =>
  e !== null &&
  typeof e === 'object' &&
  REQUIRED.every((key) => typeof e[key] === 'string' && e[key] !== '') &&
  (e.salary == null || typeof e.salary === 'number')

// Гараар засагдсан, эвдэрсэн эсвэл гаднаас оруулсан мөрийг алгасаж, дутуу талбарыг нөхнө.
// Ижил id эсвэл имэйлтэй мөрийн эхнийхийг л үлдээнэ: эс бөгөөс нэгийг устгахад хоёулаа устана.
export function sanitizeEmployees(data) {
  if (!Array.isArray(data)) return null
  const ids = new Set()
  const emails = new Set()
  return data.filter(isEmployee).flatMap((e) => {
    if (ids.has(e.id) || emails.has(e.email)) return []
    ids.add(e.id)
    emails.add(e.email)
    const status = e.status in STATUSES ? e.status : 'active'
    const endDate = status === 'ended' && typeof e.endDate === 'string' ? e.endDate : ''
    return [{ department: '', salary: null, ...e, status, endDate }]
  })
}

// localStorage-оос жагсаалтыг уншина. Анх удаа нээж байвал жишээ өгөгдөл буцаана.
export function loadEmployees() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return seedEmployees
    return sanitizeEmployees(JSON.parse(raw)) ?? seedEmployees
  } catch {
    return seedEmployees
  }
}

// Амжилттай хадгалсан бол true
export function saveEmployees(employees) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(employees))
    return true
  } catch {
    return false
  }
}

// Нөөц хуулбарын файлаас ажилтнуудыг уншина. Буруу файл бол алдааны тайлбар буцаана.
export function parseBackup(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    return { error: 'Файл JSON биш байна. Энэ системээс татсан нөөц файлаа сонгоно уу.' }
  }
  const list = Array.isArray(data) ? data : data?.employees
  const employees = sanitizeEmployees(list)
  if (!employees) return { error: 'Файлд ажилтны жагсаалт олдсонгүй.' }
  // Хуучин (1-р хувилбарын) нөөцөд түүх байхгүй
  const history = Array.isArray(data?.history)
    ? data.history.filter((h) => h && typeof h.text === 'string')
    : null
  return { employees, history, skipped: list.length - employees.length }
}

export const backupJSON = (employees, history = []) =>
  JSON.stringify(
    { app: 'ems', version: 2, exportedAt: new Date().toISOString(), employees, history },
    null,
    2,
  )

export function loadHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')
    return Array.isArray(data) ? data.filter((h) => h && typeof h.text === 'string') : []
  } catch {
    return []
  }
}

// shortcut: сүүлийн 200 үйлдлийг л хадгална, localStorage дүүргэхгүйн тулд
export function saveHistory(history) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, HISTORY_LIMIT)))
  } catch {
    // түүх хадгалагдахгүй байсан ч үндсэн өгөгдөлд нөлөөлөхгүй
  }
}

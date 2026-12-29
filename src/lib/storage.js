import { seedEmployees } from '../data/seed.js'

export const STORAGE_KEY = 'ems.employees'

const REQUIRED = ['id', 'lastName', 'firstName', 'position', 'phone', 'email', 'hireDate']
const isEmployee = (e) =>
  e !== null &&
  typeof e === 'object' &&
  REQUIRED.every((key) => typeof e[key] === 'string' && e[key] !== '') &&
  (e.salary == null || typeof e.salary === 'number')

// localStorage-оос жагсаалтыг уншина. Анх удаа нээж байвал жишээ өгөгдөл буцаана.
export function loadEmployees() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return seedEmployees
    const data = JSON.parse(raw)
    if (!Array.isArray(data)) return seedEmployees
    // Гараар засагдсан эсвэл эвдэрсэн мөрийг алгасна, эс бөгөөс хуудас бүхэлдээ унана
    return data.filter(isEmployee).map((e) => ({ department: '', salary: null, ...e }))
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

export const emptyEmployee = {
  lastName: '',
  firstName: '',
  position: '',
  department: '',
  phone: '',
  email: '',
  hireDate: '',
  salary: '',
}

// Оруулах үед шүүх дүрэм: тохирохгүй тэмдэгтийг бичихэд нь хаяна
export const inputFilters = {
  lastName: (v) => v.replace(/[^\p{L}\s-]/gu, ''),
  firstName: (v) => v.replace(/[^\p{L}\s-]/gu, ''),
  // "+976 9911 2233" гэж хуулж оруулбал улсын кодыг хасна
  phone: (v) => v.replace(/\D/g, '').replace(/^976(?=\d{8})/, '').slice(0, 8),
  email: (v) => v.replace(/\s/g, ''),
  salary: (v) => v.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12),
}

export const MIN_HIRE_DATE = '1950-01-01'
// Орон нутгийн цагаар өнөөдөр, YYYY-MM-DD
export const today = () => new Date().toLocaleDateString('sv')

const NAME = /^\p{L}+([\s-]\p{L}+)*$/u

const normalize = (text) => text.trim().toLocaleLowerCase('mn')

// "программист" гэж бичсэн ч бүртгэлтэй "Программист"-тай нэг гэж үзнэ
const matchKnown = (value, known) => known.find((k) => normalize(k) === normalize(value)) ?? value.trim()

// Маягтын утгыг хадгалахад бэлэн болгож цэвэрлэнэ
export function cleanEmployee(form, positions, departments = []) {
  return {
    lastName: form.lastName.trim(),
    firstName: form.firstName.trim(),
    position: matchKnown(form.position, positions),
    department: matchKnown(form.department, departments),
    phone: form.phone.replace(/[\s-]/g, ''),
    email: form.email.trim().toLowerCase(),
    hireDate: form.hireDate,
    salary: form.salary === '' ? null : Number(form.salary),
  }
}

// Алдаатай талбар бүрт { талбар: тайлбар } буцаана. Хоосон бол алдаагүй.
export function validateEmployee(employee, others) {
  const errors = {}
  if (!employee.lastName) errors.lastName = 'Овгоо оруулна уу'
  else if (!NAME.test(employee.lastName)) errors.lastName = 'Овогт зөвхөн үсэг бичнэ үү'
  if (!employee.firstName) errors.firstName = 'Нэрээ оруулна уу'
  else if (!NAME.test(employee.firstName)) errors.firstName = 'Нэрэнд зөвхөн үсэг бичнэ үү'
  if (!employee.position) errors.position = 'Албан тушаал оруулна уу'
  if (!/^\d{8}$/.test(employee.phone)) errors.phone = 'Утасны дугаар 8 оронтой байна'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(employee.email)) {
    errors.email = 'Имэйлээ name@company.mn хэлбэрээр оруулна уу'
  } else if (others.some((o) => o.email === employee.email)) {
    errors.email = 'Энэ имэйлтэй ажилтан бүртгэлтэй байна'
  }
  if (!employee.hireDate) errors.hireDate = 'Ажилд орсон огноог сонгоно уу'
  else if (employee.hireDate > today()) errors.hireDate = 'Ирээдүйн огноо сонгож болохгүй'
  else if (employee.hireDate < MIN_HIRE_DATE) errors.hireDate = '1950 оноос хойшхи огноо сонгоно уу'
  return errors
}

// Нэр эсвэл овгоор хайж, албан тушаалаар шүүнэ. Хоосон position = бүгд.
export function filterEmployees(employees, { query, position }) {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  return employees
    .filter((e) => !position || e.position === position)
    .filter((e) => {
      const name = normalize(`${e.lastName} ${e.firstName}`)
      return words.every((word) => name.includes(word))
    })
    .sort((a, b) => a.firstName.localeCompare(b.firstName, 'mn'))
}

// [{ name, count }] — олон ажилтантай тушаал эхэнд
export function countPositions(employees) {
  const counts = new Map()
  for (const { position } of employees) counts.set(position, (counts.get(position) ?? 0) + 1)
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'mn'))
}

const HUES = [222, 158, 14, 268, 38, 190, 330]

// Тушаал бүрт тогтмол өнгө. shortcut: 7-оос олон тушаал бол өнгө давхцана, тэр үед HUES-ийг өргөтгөнө
export function positionHue(name) {
  let hash = 0
  for (const char of name) hash = (hash * 43 + char.codePointAt(0)) >>> 0
  return HUES[hash % HUES.length]
}

export const formatDate =(iso) => iso.replaceAll('-', '.')
export const formatPhone = (phone) => phone.replace(/^(\d{4})(\d{4})$/, '$1 $2')
export const formatSalary = (salary) =>
  salary === null ? 'Оруулаагүй' : `${String(salary).replace(/\B(?=(\d{3})+$)/g, ',')} ₮`

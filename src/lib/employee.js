export const emptyEmployee = {
  lastName: '',
  firstName: '',
  position: '',
  department: '',
  phone: '',
  email: '',
  hireDate: '',
  salary: '',
  status: 'active',
  endDate: '',
}

// Оруулах үед шүүх дүрэм: тохирохгүй тэмдэгтийг бичихэд нь хаяна
export const inputFilters = {
  lastName: (v) => v.replace(/[^\p{L}\s-]/gu, ''),
  firstName: (v) => v.replace(/[^\p{L}\s-]/gu, ''),
  // "+976 9911 2233" гэж хуулж оруулбал улсын кодыг хасна
  phone: (v) =>
    v
      .replace(/\D/g, '')
      .replace(/^976(?=\d{8})/, '')
      .slice(0, 8),
  email: (v) => v.replace(/\s/g, ''),
  salary: (v) => v.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12),
}

export const MIN_HIRE_DATE = '1950-01-01'
// Орон нутгийн цагаар өнөөдөр, YYYY-MM-DD
export const today = () => new Date().toLocaleDateString('sv')

// 2023-02-30 гэх мэт байхгүй огноог үгүйсгэнэ
export const isRealDate = (iso) =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso) && new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso

// Гараар бичих: цифрийг ЖЖЖЖ.СС.ӨӨ болгож цэгийг өөрөө тавина. Бүтэн, бодит огноо бол ISO буцаана.
export function typeDate(text) {
  const digits = text.replace(/\D/g, '').slice(0, 8)
  if (digits.length === 8) {
    const iso = `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`
    if (isRealDate(iso)) return iso
  }
  return [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6)].filter(Boolean).join('.')
}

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
    status: form.status in STATUSES ? form.status : 'active',
    // Гарсан огноо зөвхөн "Ажлаас гарсан" төлөвт утгатай
    endDate: form.status === 'ended' ? (form.endDate ?? '') : '',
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
  else if (others.some((o) => o.phone === employee.phone))
    errors.phone = 'Энэ утасны дугаартай ажилтан бүртгэлтэй байна'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(employee.email)) {
    errors.email = 'Имэйлээ name@company.mn хэлбэрээр оруулна уу'
  } else if (others.some((o) => o.email === employee.email)) {
    errors.email = 'Энэ имэйлтэй ажилтан бүртгэлтэй байна'
  }
  if (!employee.hireDate) errors.hireDate = 'Ажилд орсон огноог сонгоно уу'
  else if (!isRealDate(employee.hireDate)) errors.hireDate = 'Огноог 2023.03.13 хэлбэрээр бүтэн оруулна уу'
  else if (employee.hireDate > today()) errors.hireDate = 'Ирээдүйн огноо сонгож болохгүй'
  else if (employee.hireDate < MIN_HIRE_DATE) errors.hireDate = '1950 оноос хойшхи огноо сонгоно уу'
  if (employee.status === 'ended') {
    if (!employee.endDate) errors.endDate = 'Ажлаас гарсан огноог сонгоно уу'
    else if (!isRealDate(employee.endDate)) errors.endDate = 'Огноог 2023.03.13 хэлбэрээр бүтэн оруулна уу'
    else if (employee.endDate > today()) errors.endDate = 'Ирээдүйн огноо сонгож болохгүй'
    else if (isRealDate(employee.hireDate) && employee.endDate < employee.hireDate) {
      errors.endDate = 'Ажилд орсон огнооноос өмнө байж болохгүй'
    }
  }
  return errors
}

const byName = (a, b) =>
  a.firstName.localeCompare(b.firstName, 'mn') || a.lastName.localeCompare(b.lastName, 'mn')

// Эрэмбэлэх баганууд. Цалингүй ажилтан хамгийн бага цалинтай гэж тооцогдоно.
export const SORTS = {
  name: { label: 'Нэр', compare: byName },
  position: { label: 'Албан тушаал', compare: (a, b) => a.position.localeCompare(b.position, 'mn') },
  hireDate: { label: 'Ажилд орсон', compare: (a, b) => a.hireDate.localeCompare(b.hireDate) },
  salary: { label: 'Цалин', compare: (a, b) => (a.salary ?? -1) - (b.salary ?? -1) },
}

// Нэр, овгоор хайж; тушаал, хэлтэс, цалингаар шүүж; эрэмбэлнэ. Хоосон утга = шүүхгүй.
export function filterEmployees(
  employees,
  {
    query,
    position,
    department = '',
    status = '',
    minSalary = '',
    maxSalary = '',
    sort = { key: 'name', dir: 'asc' },
  },
) {
  const sign = sort.dir === 'desc' ? -1 : 1
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const min = minSalary === '' ? -Infinity : Number(minSalary)
  const max = maxSalary === '' ? Infinity : Number(maxSalary)
  const bySalary = minSalary !== '' || maxSalary !== ''
  return (
    employees
      .filter((e) => !position || e.position === position)
      .filter((e) => !department || e.department === department)
      .filter((e) => !status || (e.status ?? 'active') === status)
      // Цалингаар шүүж байхад цалин оруулаагүй ажилтан харагдахгүй
      .filter((e) => !bySalary || (e.salary != null && e.salary >= min && e.salary <= max))
      .filter((e) => {
        // Нэр, овог, утас, имэйлээр хайна
        const text = normalize(`${e.lastName} ${e.firstName} ${e.phone} ${e.email}`)
        return words.every((word) => text.includes(word))
      })
      .sort((a, b) => sign * SORTS[sort.key].compare(a, b) || byName(a, b))
  )
}

// "2 жил 3 сар" хэлбэрээр ажилласан хугацаа
// '2023-03-13' → орон нутгийн цагаар тэр өдрийн 00:00
export const localDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Ажлаас гарсан бол гарсан өдөр хүртэл тоолно
export function formatTenure(hireDate, now = new Date()) {
  const [y, m, d] = hireDate.split('-').map(Number)
  let months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m)
  if (now.getDate() < d) months -= 1
  if (months < 1) return '1 сар хүрэхгүй'
  const years = Math.floor(months / 12)
  const rest = months % 12
  return [years && `${years} жил`, rest && `${rest} сар`].filter(Boolean).join(' ')
}

const CSV_COLUMNS = [
  ['Овог', 'lastName'],
  ['Нэр', 'firstName'],
  ['Албан тушаал', 'position'],
  ['Хэлтэс', 'department'],
  ['Утас', 'phone'],
  ['Имэйл', 'email'],
  ['Ажилд орсон', 'hireDate'],
  ['Цалин', 'salary'],
  ['Төлөв', 'status'],
  ['Гарсан огноо', 'endDate'],
]

const csvCell = (value) => {
  let text = value == null ? '' : String(value)
  // Excel "=..." гэх мэтийг томьёо гэж ажиллуулахаас сэргийлнэ
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

// Excel кирилл үсгийг зөв уншихын тулд BOM-оор эхэлнэ
export function toCSV(employees) {
  const rows = [
    CSV_COLUMNS.map(([label]) => label),
    ...employees.map((e) =>
      CSV_COLUMNS.map(([, key]) => (key === 'status' ? STATUSES[e.status ?? 'active'] : e[key])),
    ),
  ]
  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
}

const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000

// Жагсаалтын нийлбэр үзүүлэлт. Цалингүй ажилтныг цалингийн дунджид оруулахгүй.
// Ажлаас гарсан ажилтан цалингийн сан, дундаж цалин, дундаж ажилласан жилд орохгүй
export function summarize(employees, now = Date.now()) {
  const current = employees.filter((e) => e.status !== 'ended')
  const salaries = current.map((e) => e.salary).filter((s) => typeof s === 'number')
  const payroll = salaries.reduce((sum, s) => sum + s, 0)
  const years = current.reduce((sum, e) => sum + (now - Date.parse(e.hireDate)) / YEAR_MS, 0)
  return {
    count: employees.length,
    current: current.length,
    payroll,
    averageSalary: salaries.length ? Math.round(payroll / salaries.length) : null,
    averageYears: current.length ? years / current.length : null,
  }
}

// [{ name, count }] — олон ажилтантай тушаал эхэнд
export function countPositions(employees) {
  const counts = new Map()
  for (const { position } of employees) counts.set(position, (counts.get(position) ?? 0) + 1)
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'mn'))
}

// Өнгөний хүрээн дээр хоорондоо 26°-аас дээш зайтай 10 өнгө (ойрхон өнгө ялгагдахгүй болохоос сэргийлнэ)
const HUES = [222, 150, 14, 262, 40, 190, 335, 100, 300, 70]

const hashHue = (name) => {
  let hash = 0
  for (const char of name) hash = (hash * 43 + char.codePointAt(0)) >>> 0
  return hash
}

// Тушаал бүрт өнгө оноож { нэр: hue } буцаана. Нэрээс тооцсон өнгө нь өөр тушаалд
// оноогдсон бол дараагийн чөлөөтэйг авна, тиймээс 10 хүртэлх тушаалд өнгө давхцахгүй.
// shortcut: 10-аас олон тушаал бол өнгө давтагдана; шошгон дээр нэр нь бичигдэх тул ялгагдана
// previous: өмнө оноосон өнгө. Байгаа тушаалын өнгийг хэзээ ч солихгүй, зөвхөн шинэд чөлөөтэйг онооно.
export function assignHues(names, previous = {}) {
  const unique = [...new Set(names)]
  const hues = {}
  const used = new Set()
  for (const name of unique) {
    if (name in previous) {
      hues[name] = previous[name]
      used.add(previous[name])
    }
  }
  const sorted = unique.filter((n) => !(n in hues)).sort((a, b) => a.localeCompare(b, 'mn'))
  if (used.size >= HUES.length) used.clear()
  for (const name of sorted) {
    let i = hashHue(name) % HUES.length
    for (let tries = 0; tries < HUES.length && used.has(HUES[i]); tries++) i = (i + 1) % HUES.length
    hues[name] = HUES[i]
    used.add(HUES[i])
    if (used.size === HUES.length) used.clear()
  }
  return hues
}

export const formatDate = (iso) => iso.replaceAll('-', '.')
export const formatPhone = (phone) => phone.replace(/^(\d{4})(\d{4})$/, '$1 $2')
export const formatSalary = (salary) =>
  salary === null ? 'Оруулаагүй' : `${String(salary).replace(/\B(?=(\d{3})+$)/g, ',')} ₮`

// Ажилтны төлөв. Хуучин өгөгдөлд төлөв байхгүй бол идэвхтэй гэж үзнэ.
export const STATUSES = {
  active: 'Идэвхтэй',
  leave: 'Чөлөөтэй',
  ended: 'Ажлаас гарсан',
}

// RFC 4180 маягийн CSV: хашилттай нүд, "" гэсэн хашилт, нүдэн доторх мөр шилжилтийг дэмжинэ
export function parseCSV(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  const src = text.replace(/^\uFEFF/, '')
  // Зарим Excel ";"-ээр тусгаарладаг: гарчгийн мөрөөс тодорхойлно
  const firstLine = src.split(/\r?\n/, 1)[0]
  const delimiter = !firstLine.includes(',') && firstLine.includes(';') ? ';' : ','
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === delimiter) {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += ch
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

const statusFromLabel = (label) =>
  Object.keys(STATUSES).find((key) => normalize(STATUSES[key]) === normalize(label ?? '')) ?? 'active'

// CSV-ийн мөр бүрийг шалгаж, зөвийг нь нэмэхэд бэлэн болгоно. Буруу мөрийг дугаар, шалтгаантай нь буцаана.
export const IMPORT_LIMIT = 5000

export function importCSV(text, existing) {
  const [header = [], ...rows] = parseCSV(text)
  if (rows.length > IMPORT_LIMIT) {
    return {
      valid: [],
      invalid: [],
      error: `Нэг удаад ${IMPORT_LIMIT}-аас олон мөр оруулах боломжгүй. Файлаа хувааж оруулна уу.`,
    }
  }
  const index = Object.fromEntries(header.map((label, i) => [normalize(label), i]))
  // Хэлтэс, цалин, төлөв заавал биш
  const optional = ['department', 'salary', 'status', 'endDate']
  const missing = CSV_COLUMNS.filter(
    ([label, key]) => !optional.includes(key) && !(normalize(label) in index),
  )
  if (missing.length) {
    return { valid: [], invalid: [], error: `Гарчиг дутуу: ${missing.map(([label]) => label).join(', ')}` }
  }
  const positions = [...new Set(existing.map((e) => e.position))]
  const departments = [...new Set(existing.map((e) => e.department).filter(Boolean))]
  const valid = []
  const invalid = []
  rows.forEach((cells, i) => {
    // Экспортын үед томьёоноос хамгаалж нэмсэн ' тэмдгийг буцааж хасна
    const get = (label) => (cells[index[normalize(label)]] ?? '').trim().replace(/^'(?=[=+\-@])/, '')
    const form = {
      lastName: get('Овог'),
      firstName: get('Нэр'),
      position: get('Албан тушаал'),
      department: get('Хэлтэс'),
      phone: inputFilters.phone(get('Утас')),
      email: get('Имэйл'),
      hireDate: typeDate(get('Ажилд орсон')),
      salary: inputFilters.salary(get('Цалин')),
      status: statusFromLabel(get('Төлөв')),
      endDate: typeDate(get('Гарсан огноо')),
    }
    const employee = cleanEmployee(form, positions, departments)
    const errors = validateEmployee(employee, [...existing, ...valid])
    const first = Object.values(errors)[0]
    if (first) invalid.push({ row: i + 2, name: `${form.lastName} ${form.firstName}`.trim(), reason: first })
    else valid.push(employee)
  })
  // Одоо байхгүй тушаал, хэлтсийг баталгаажуулах цонхонд харуулна
  const newOf = (key, known) => [...new Set(valid.map((e) => e[key]).filter((v) => v && !known.includes(v)))]
  return {
    valid,
    invalid,
    newPositions: newOf('position', positions),
    newDepartments: newOf('department', departments),
    error: null,
  }
}

// Хэлтэс бүрийн тоо, дундаж цалин. Хэлтэсгүйг "Хэлтэсгүй" гэж бүлэглэнэ.
export function byDepartment(employees) {
  const groups = new Map()
  for (const e of employees) {
    const name = e.department || 'Хэлтэсгүй'
    const group = groups.get(name) ?? { name, count: 0, salaries: [] }
    group.count += 1
    if (typeof e.salary === 'number' && e.status !== 'ended') group.salaries.push(e.salary)
    groups.set(name, group)
  }
  return [...groups.values()].map(({ name, count, salaries }) => ({
    name,
    count,
    averageSalary: salaries.length ? Math.round(salaries.reduce((a, b) => a + b, 0) / salaries.length) : null,
  }))
}

const FIELD_LABELS = {
  lastName: 'овог',
  firstName: 'нэр',
  position: 'албан тушаал',
  department: 'хэлтэс',
  phone: 'утас',
  email: 'имэйл',
  hireDate: 'ажилд орсон огноо',
  salary: 'цалин',
  status: 'төлөв',
  endDate: 'ажлаас гарсан огноо',
}
const showValue = (key, value) => {
  if (value == null || value === '') return '—'
  if (key === 'salary') return formatSalary(value)
  if (key === 'hireDate' || key === 'endDate') return formatDate(value)
  if (key === 'status') return STATUSES[value] ?? value
  return String(value)
}

// Засварын түүхэд: юу юунаас юу болсон
export function describeChanges(before, after) {
  return Object.keys(FIELD_LABELS)
    .filter((key) => (before[key] ?? '') !== (after[key] ?? ''))
    .map((key) => `${FIELD_LABELS[key]}: ${showValue(key, before[key])} → ${showValue(key, after[key])}`)
}

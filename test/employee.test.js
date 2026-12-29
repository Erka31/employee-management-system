import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import {
  cleanEmployee,
  countPositions,
  emptyEmployee,
  filterEmployees,
  formatSalary,
  formatTenure,
  toCSV,
  inputFilters,
  isRealDate,
  typeDate,
  summarize,
  today,
  validateEmployee,
} from '../src/lib/employee.js'

const valid = {
  lastName: 'Батболд',
  firstName: 'Номин',
  position: 'Программист',
  department: 'Технологи',
  phone: '99000001',
  email: 'nomin@example.com',
  hireDate: '2023-03-13',
  salary: 3800000,
}

test('cleanEmployee: хоосон зай, утасны зураас, имэйлийн том үсгийг цэвэрлэнэ', () => {
  const form = { ...emptyEmployee, lastName: ' Дорж ', firstName: 'Өнөрмаа ', position: 'Нягтлан',
    phone: '9900-0003', email: ' Unurmaa@Example.com ', hireDate: '2019-06-17', salary: '3200000' }
  const result = cleanEmployee(form, [])
  assert.equal(result.lastName, 'Дорж')
  assert.equal(result.phone, '99000003')
  assert.equal(result.email, 'unurmaa@example.com')
  assert.equal(result.salary, 3200000)
})

test('cleanEmployee: бүртгэлтэй тушаал, хэлтэстэй том жижиг үсэг ялгахгүй нэгтгэнэ', () => {
  const form = { ...emptyEmployee, position: 'программист', department: ' технологи ' }
  const result = cleanEmployee(form, ['Программист'], ['Технологи'])
  assert.equal(result.position, 'Программист')
  assert.equal(result.department, 'Технологи')
})

test('cleanEmployee: цалин хоосон бол null', () => {
  assert.equal(cleanEmployee(emptyEmployee, []).salary, null)
})

test('validateEmployee: зөв мэдээлэлд алдаагүй', () => {
  assert.deepEqual(validateEmployee(valid, []), {})
})

test('validateEmployee: дутуу, буруу талбар бүрийг мэдэгдэнэ', () => {
  const errors = validateEmployee({ ...valid, lastName: '', phone: '9900', email: 'nomin', hireDate: '' }, [])
  assert.deepEqual(Object.keys(errors).sort(), ['email', 'hireDate', 'lastName', 'phone'])
})

test('inputFilters: утас, цалинд зөвхөн тоо, нэрэнд зөвхөн үсэг', () => {
  assert.equal(inputFilters.phone('99ab-11 22c33'), '99112233')
  assert.equal(inputFilters.phone('991122334455'), '99112233')
  assert.equal(inputFilters.phone('+976 9911 2233'), '99112233')
  assert.equal(inputFilters.salary('00 2,500,000₮'), '2500000')
  assert.equal(inputFilters.firstName('Номин123!@'), 'Номин')
  assert.equal(inputFilters.lastName('Батболд-Дорж'), 'Батболд-Дорж')
  assert.equal(inputFilters.email(' nomin @example.com '), 'nomin@example.com')
})

test('validateEmployee: нэрэнд зөвхөн үсэг, огноо ирээдүй эсвэл хэт хуучин биш', () => {
  const errors = validateEmployee({ ...valid, firstName: '-', lastName: 'Бат  -', hireDate: '9999-01-01' }, [])
  assert.deepEqual(Object.keys(errors).sort(), ['firstName', 'hireDate', 'lastName'])
  assert.ok(validateEmployee({ ...valid, hireDate: '1900-01-01' }, []).hireDate)
  assert.deepEqual(validateEmployee({ ...valid, hireDate: today() }, []), {})
})

test('typeDate: цэгийг өөрөө тавьж, бүтэн бодит огноог ISO болгоно', () => {
  assert.equal(typeDate('2023'), '2023')
  assert.equal(typeDate('20230'), '2023.0')
  assert.equal(typeDate('2023.03.1'), '2023.03.1')
  assert.equal(typeDate('20230313'), '2023-03-13')
  assert.equal(typeDate('2023/03/13'), '2023-03-13')
  assert.equal(typeDate('2023.03.13 99'), '2023-03-13')
  assert.equal(typeDate('20230230'), '2023.02.30')
  assert.equal(typeDate('abc'), '')
})

test('validateEmployee: дутуу эсвэл байхгүй огноог хүлээж авахгүй', () => {
  assert.match(validateEmployee({ ...valid, hireDate: '2023.03' }, []).hireDate, /бүтэн/)
  assert.match(validateEmployee({ ...valid, hireDate: '2023.02.30' }, []).hireDate, /бүтэн/)
  assert.equal(isRealDate('2024-02-29'), true)
  assert.equal(isRealDate('2023-02-29'), false)
})

test('validateEmployee: давхардсан имэйлийг хориглоно', () => {
  const errors = validateEmployee(valid, [{ ...valid, id: 'x' }])
  assert.match(errors.email, /бүртгэлтэй/)
})

const list = [
  { ...valid, id: '1' },
  { ...valid, id: '2', lastName: 'Ганзориг', firstName: 'Тэмүүлэн' },
  { ...valid, id: '3', lastName: 'Дорж', firstName: 'Анар', position: 'Дизайнер' },
]

test('filterEmployees: нэр, овгоор том жижиг үсэг ялгахгүй хайна', () => {
  assert.deepEqual(filterEmployees(list, { query: 'НОМ', position: '' }).map((e) => e.id), ['1'])
  assert.deepEqual(filterEmployees(list, { query: 'дорж анар', position: '' }).map((e) => e.id), ['3'])
})

test('filterEmployees: тушаалаар шүүж, нэрээр эрэмбэлнэ', () => {
  assert.deepEqual(filterEmployees(list, { query: '', position: 'Программист' }).map((e) => e.id), ['1', '2'])
  assert.deepEqual(filterEmployees(list, { query: '', position: '' }).map((e) => e.id), ['3', '1', '2'])
})

test('filterEmployees: баганаар өсөх, буурах эрэмбэлнэ', () => {
  const rows = [
    { ...valid, id: 'a', firstName: 'Анар', hireDate: '2020-01-01', salary: 2000000 },
    { ...valid, id: 'b', firstName: 'Бат', hireDate: '2024-01-01', salary: null },
    { ...valid, id: 'c', firstName: 'Ваня', hireDate: '2018-01-01', salary: 5000000 },
  ]
  const ids = (key, dir) => filterEmployees(rows, { query: '', position: '', sort: { key, dir } }).map((e) => e.id)
  assert.deepEqual(ids('salary', 'desc'), ['c', 'a', 'b'])
  assert.deepEqual(ids('salary', 'asc'), ['b', 'a', 'c'])
  assert.deepEqual(ids('hireDate', 'asc'), ['c', 'a', 'b'])
  assert.deepEqual(ids('name', 'desc'), ['c', 'b', 'a'])
})

test('summarize: тоо, цалингийн сан, дундаж; цалингүйг дунджид оруулахгүй', () => {
  const now = Date.parse('2026-01-01')
  const rows = [
    { ...valid, hireDate: '2024-01-01', salary: 2000000 },
    { ...valid, hireDate: '2022-01-01', salary: 3000000 },
    { ...valid, hireDate: '2025-01-01', salary: null },
  ]
  const s = summarize(rows, now)
  assert.equal(s.count, 3)
  assert.equal(s.payroll, 5000000)
  assert.equal(s.averageSalary, 2500000)
  assert.ok(Math.abs(s.averageYears - 7 / 3) < 0.01)
  assert.deepEqual(summarize([]), { count: 0, payroll: 0, averageSalary: null, averageYears: null })
})

test('filterEmployees: хэлтэс, цалингийн хязгаараар шүүнэ; цалингүйг хасна', () => {
  const rows = [
    { ...valid, id: 'a', department: 'Технологи', salary: 2000000 },
    { ...valid, id: 'b', department: 'Санхүү', salary: 3500000 },
    { ...valid, id: 'c', department: 'Технологи', salary: null },
  ]
  const ids = (opts) => filterEmployees(rows, { query: '', position: '', ...opts }).map((e) => e.id).sort()
  assert.deepEqual(ids({ department: 'Технологи' }), ['a', 'c'])
  assert.deepEqual(ids({ minSalary: '2500000' }), ['b'])
  assert.deepEqual(ids({ maxSalary: '2000000' }), ['a'])
  assert.deepEqual(ids({ minSalary: '1000000', maxSalary: '4000000', department: 'Технологи' }), ['a'])
})

test('formatTenure: жил, сараар', () => {
  const now = new Date(2026, 11, 30)
  assert.equal(formatTenure('2023-03-13', now), '3 жил 9 сар')
  assert.equal(formatTenure('2025-12-30', now), '1 жил')
  assert.equal(formatTenure('2026-06-30', now), '6 сар')
  assert.equal(formatTenure('2026-12-01', now), '1 сар хүрэхгүй')
  assert.equal(formatTenure('2026-11-30', now), '1 сар')
})

test('toCSV: BOM, гарчиг, таслал, хашилт, томьёоноос хамгаалах', () => {
  const csv = toCSV([{ ...valid, lastName: '=SUM(A1)', position: 'Ахлах, "senior"', salary: null }])
  assert.ok(csv.startsWith('\uFEFFОвог,Нэр,'))
  const [, row] = csv.slice(1).split('\r\n')
  assert.equal(row, `'=SUM(A1),Номин,"Ахлах, ""senior""",Технологи,99000001,nomin@example.com,2023-03-13,`)
})

test('countPositions: олон ажилтантай тушаал эхэнд', () => {
  assert.deepEqual(countPositions(list), [
    { name: 'Программист', count: 2 },
    { name: 'Дизайнер', count: 1 },
  ])
})

test('formatSalary', () => {
  assert.equal(formatSalary(3800000), '3,800,000 ₮')
  assert.equal(formatSalary(null), 'Оруулаагүй')
})

// localStorage-ийн оронд энгийн Map
const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
}
const { STORAGE_KEY, loadEmployees, saveEmployees } = await import('../src/lib/storage.js')
const { seedEmployees } = await import('../src/data/seed.js')

beforeEach(() => store.clear())

test('loadEmployees: анх нээхэд жишээ өгөгдөл', () => {
  assert.equal(loadEmployees(), seedEmployees)
})

test('saveEmployees + loadEmployees: хадгалснаа буцааж уншина', () => {
  const data = [{ ...valid, id: 'a' }]
  assert.equal(saveEmployees(data), true)
  assert.deepEqual(loadEmployees(), data)
})

test('loadEmployees: эвдэрсэн JSON бол жишээ өгөгдөл', () => {
  store.set(STORAGE_KEY, '{эвдэрсэн')
  assert.equal(loadEmployees(), seedEmployees)
})

test('loadEmployees: дутуу мөрийг алгасаж, хоосон талбарыг нөхнө', () => {
  const { department, salary, ...minimal } = { ...valid, id: 'b' }
  store.set(STORAGE_KEY, JSON.stringify([{ id: 'x', firstName: 'Дутуу' }, null, minimal]))
  assert.deepEqual(loadEmployees(), [{ ...minimal, department: '', salary: null }])
})

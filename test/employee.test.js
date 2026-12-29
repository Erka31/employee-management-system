import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import {
  cleanEmployee,
  countPositions,
  emptyEmployee,
  filterEmployees,
  formatSalary,
  inputFilters,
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

import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import {
  assignHues,
  byDepartment,
  cleanEmployee,
  countPositions,
  describeChanges,
  emptyEmployee,
  filterEmployees,
  formatSalary,
  formatTenure,
  IMPORT_LIMIT,
  importCSV,
  localDate,
  parseCSV,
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
  const form = {
    ...emptyEmployee,
    lastName: ' Дорж ',
    firstName: 'Өнөрмаа ',
    position: 'Нягтлан',
    phone: '9900-0003',
    email: ' Unurmaa@Example.com ',
    hireDate: '2019-06-17',
    salary: '3200000',
  }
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
  const errors = validateEmployee(
    { ...valid, firstName: '-', lastName: 'Бат  -', hireDate: '9999-01-01' },
    [],
  )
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
  assert.deepEqual(
    filterEmployees(list, { query: 'НОМ', position: '' }).map((e) => e.id),
    ['1'],
  )
  assert.deepEqual(
    filterEmployees(list, { query: 'дорж анар', position: '' }).map((e) => e.id),
    ['3'],
  )
})

test('filterEmployees: тушаалаар шүүж, нэрээр эрэмбэлнэ', () => {
  assert.deepEqual(
    filterEmployees(list, { query: '', position: 'Программист' }).map((e) => e.id),
    ['1', '2'],
  )
  assert.deepEqual(
    filterEmployees(list, { query: '', position: '' }).map((e) => e.id),
    ['3', '1', '2'],
  )
})

test('filterEmployees: баганаар өсөх, буурах эрэмбэлнэ', () => {
  const rows = [
    { ...valid, id: 'a', firstName: 'Анар', hireDate: '2020-01-01', salary: 2000000 },
    { ...valid, id: 'b', firstName: 'Бат', hireDate: '2024-01-01', salary: null },
    { ...valid, id: 'c', firstName: 'Ваня', hireDate: '2018-01-01', salary: 5000000 },
  ]
  const ids = (key, dir) =>
    filterEmployees(rows, { query: '', position: '', sort: { key, dir } }).map((e) => e.id)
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
  assert.deepEqual(summarize([]), {
    count: 0,
    current: 0,
    payroll: 0,
    averageSalary: null,
    averageYears: null,
  })
})

test('filterEmployees: хэлтэс, цалингийн хязгаараар шүүнэ; цалингүйг хасна', () => {
  const rows = [
    { ...valid, id: 'a', department: 'Технологи', salary: 2000000 },
    { ...valid, id: 'b', department: 'Санхүү', salary: 3500000 },
    { ...valid, id: 'c', department: 'Технологи', salary: null },
  ]
  const ids = (opts) =>
    filterEmployees(rows, { query: '', position: '', ...opts })
      .map((e) => e.id)
      .sort()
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
  assert.equal(
    row,
    `'=SUM(A1),Номин,"Ахлах, ""senior""",Технологи,99000001,nomin@example.com,2023-03-13,,Идэвхтэй,`,
  )
})

test('parseCSV: хашилт, таслал, мөр шилжилт, ";" тусгаарлагч', () => {
  assert.deepEqual(parseCSV('\uFEFFa,b\r\n"x, ""y""",2\n\n'), [
    ['a', 'b'],
    ['x, "y"', '2'],
  ])
  assert.deepEqual(parseCSV('a;b\n1;2'), [
    ['a', 'b'],
    ['1', '2'],
  ])
  assert.deepEqual(parseCSV('a,b\n"мөр\nшилжсэн",2'), [
    ['a', 'b'],
    ['мөр\nшилжсэн', '2'],
  ])
})

test('importCSV: экспортолсон файлыг буцааж уншина; алдаатай, давхардсан мөрийг шалтгаантай нь алгасна', () => {
  const rows = [
    { ...valid, email: 'a@example.com', phone: '88000001', status: 'leave' },
    { ...valid, firstName: '', email: 'b@example.com', phone: '88000002' },
    { ...valid, email: 'nomin@example.com', phone: '88000003' },
  ]
  const csv = toCSV(rows)
  const { valid: ok, invalid, error } = importCSV(csv, [{ ...valid, id: 'x' }])
  assert.equal(error, null)
  assert.equal(ok.length, 1)
  assert.equal(ok[0].status, 'leave')
  assert.equal(ok[0].hireDate, '2023-03-13')
  assert.deepEqual(
    invalid.map((r) => r.row),
    [3, 4],
  )
  assert.match(invalid[1].reason, /бүртгэлтэй/)
})

test('importCSV: "2023.03.13" огноо, "3,800,000" цалин, гарчиг дутуу', () => {
  const csv =
    'Овог,Нэр,Албан тушаал,Утас,Имэйл,Ажилд орсон,Цалин\nДорж,Анар,Дизайнер,9911-2233,anar@example.com,2023.03.13,"3,800,000"'
  const { valid: ok } = importCSV(csv, [])
  assert.equal(ok[0].hireDate, '2023-03-13')
  assert.equal(ok[0].salary, 3800000)
  assert.equal(ok[0].phone, '99112233')
  assert.match(importCSV('Нэр,Имэйл\nА,a@b.mn', []).error, /Овог/)
})

test('byDepartment: тоо, дундаж цалин; хэлтэсгүйг тусад нь', () => {
  const rows = [
    { ...valid, department: 'Технологи', salary: 2000000 },
    { ...valid, department: 'Технологи', salary: null },
    { ...valid, department: '', salary: 1000000 },
  ]
  assert.deepEqual(byDepartment(rows), [
    { name: 'Технологи', count: 2, averageSalary: 2000000 },
    { name: 'Хэлтэсгүй', count: 1, averageSalary: 1000000 },
  ])
})

test('describeChanges: өөрчлөгдсөн талбарыг өмнөх → шинэ утгатай', () => {
  const after = { ...valid, salary: 4000000, status: 'leave', department: '' }
  assert.deepEqual(describeChanges({ ...valid, status: 'active' }, after), [
    'хэлтэс: Технологи → —',
    'цалин: 3,800,000 ₮ → 4,000,000 ₮',
    'төлөв: Идэвхтэй → Чөлөөтэй',
  ])
  assert.deepEqual(describeChanges(valid, { ...valid }), [])
})

test('filterEmployees: төлөвөөр шүүнэ; төлөвгүй хуучин мөр идэвхтэй', () => {
  const rows = [
    { ...valid, id: 'a' },
    { ...valid, id: 'b', status: 'ended' },
  ]
  const ids = (status) => filterEmployees(rows, { query: '', position: '', status }).map((e) => e.id)
  assert.deepEqual(ids('active'), ['a'])
  assert.deepEqual(ids('ended'), ['b'])
})

test('assignHues: 10 хүртэлх тушаалд өнгө давхцахгүй; нэрийн дараалал нөлөөлөхгүй', () => {
  const names = [
    'Программист',
    'Нягтлан бодогч',
    'Дизайнер',
    'Борлуулалтын менежер',
    'Хүний нөөцийн менежер',
    'Маркетингийн менежер',
    'Жолооч',
    'Нярав',
    'Хуульч',
    'Захирал',
  ]
  const hues = assignHues(names)
  assert.equal(new Set(Object.values(hues)).size, 10)
  assert.deepEqual(assignHues([...names].reverse()), hues)
  assert.equal(Object.keys(assignHues([...names, 'Ахлах', 'Туслах'])).length, 12)
})

test('importCSV: шинэ албан тушаал, хэлтсийг нэмж, жагсааж өгнө; байгаатай нь нэгтгэнэ', () => {
  const csv =
    'Овог,Нэр,Албан тушаал,Хэлтэс,Утас,Имэйл,Ажилд орсон\n' +
    'Болд,Анар,Маркетингийн менежер,Маркетинг,99887766,anar@example.com,2024.05.06\n' +
    'Дорж,Сүрэн,программист,технологи,88112233,suren@example.com,2020-01-01'
  const result = importCSV(csv, [{ ...valid, id: 'x' }])
  assert.deepEqual(
    result.valid.map((e) => e.position),
    ['Маркетингийн менежер', 'Программист'],
  )
  assert.deepEqual(result.newPositions, ['Маркетингийн менежер'])
  assert.deepEqual(result.newDepartments, ['Маркетинг'])
})

test('summarize: ажлаас гарсан ажилтан цалингийн сан, дунджид орохгүй', () => {
  const now = Date.parse('2026-01-01')
  const rows = [
    { ...valid, hireDate: '2024-01-01', salary: 2000000 },
    { ...valid, hireDate: '2016-01-01', salary: 9000000, status: 'ended', endDate: '2020-01-01' },
  ]
  const s = summarize(rows, now)
  assert.equal(s.count, 2)
  assert.equal(s.current, 1)
  assert.equal(s.payroll, 2000000)
  assert.equal(s.averageSalary, 2000000)
  assert.ok(Math.abs(s.averageYears - 2) < 0.01)
  assert.deepEqual(byDepartment(rows)[0], { name: 'Технологи', count: 2, averageSalary: 2000000 })
})

test('validateEmployee: ажлаас гарсан бол гарсан огноо заавал, ажилд орсноос хойш, ирээдүй биш', () => {
  const ended = { ...valid, status: 'ended' }
  assert.match(validateEmployee({ ...ended, endDate: '' }, []).endDate, /сонгоно/)
  assert.match(validateEmployee({ ...ended, endDate: '2020-01-01' }, []).endDate, /өмнө/)
  assert.match(validateEmployee({ ...ended, endDate: '9999-01-01' }, []).endDate, /Ирээдүйн/)
  assert.deepEqual(validateEmployee({ ...ended, endDate: '2024-01-01' }, []), {})
  assert.equal(cleanEmployee({ ...emptyEmployee, status: 'active', endDate: '2024-01-01' }, []).endDate, '')
})

test('formatTenure: гарсан өдөр хүртэл тоолно', () => {
  assert.equal(formatTenure('2020-01-15', localDate('2023-04-20')), '3 жил 3 сар')
})

test('validateEmployee: давхардсан утасны дугаарыг хориглоно', () => {
  const errors = validateEmployee({ ...valid, email: 'other@example.com' }, [{ ...valid, id: 'x' }])
  assert.match(errors.phone, /бүртгэлтэй/)
  assert.equal(errors.email, undefined)
})

test('filterEmployees: утас, имэйлээр хайна', () => {
  const rows = [
    { ...valid, id: 'a' },
    { ...valid, id: 'b', phone: '88112233', email: 'bold@example.com' },
  ]
  const ids = (query) => filterEmployees(rows, { query, position: '' }).map((e) => e.id)
  assert.deepEqual(ids('8811'), ['b'])
  assert.deepEqual(ids('BOLD@'), ['b'])
  assert.deepEqual(ids('номин 9900'), ['a'])
})

test('assignHues: өмнө оноосон өнгийг шинэ тушаал нэмэгдэхэд солихгүй', () => {
  const before = assignHues(['Программист', 'Дизайнер'])
  const after = assignHues(['Программист', 'Дизайнер', 'Жолооч', 'Ахлах'], before)
  assert.equal(after['Программист'], before['Программист'])
  assert.equal(after['Дизайнер'], before['Дизайнер'])
  assert.equal(new Set(Object.values(after)).size, 4)
})

test('importCSV: хэт олон мөрийг хүлээж авахгүй', () => {
  const header = 'Овог,Нэр,Албан тушаал,Утас,Имэйл,Ажилд орсон\n'
  const csv = header + 'А,Б,В,99000001,a@b.mn,2020-01-01\n'.repeat(IMPORT_LIMIT + 1)
  assert.match(importCSV(csv, []).error, /олон мөр/)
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
const { STORAGE_KEY, backupJSON, loadEmployees, parseBackup, sanitizeEmployees, saveEmployees } =
  await import('../src/lib/storage.js')
const { seedEmployees } = await import('../src/data/seed.js')

beforeEach(() => store.clear())

test('loadEmployees: анх нээхэд жишээ өгөгдөл', () => {
  assert.equal(loadEmployees(), seedEmployees)
})

test('saveEmployees + loadEmployees: хадгалснаа буцааж уншина', () => {
  const data = [{ ...valid, id: 'a' }]
  assert.equal(saveEmployees(data), true)
  assert.deepEqual(loadEmployees(), [{ ...data[0], status: 'active', endDate: '' }])
})

test('loadEmployees: эвдэрсэн JSON бол жишээ өгөгдөл', () => {
  store.set(STORAGE_KEY, '{эвдэрсэн')
  assert.equal(loadEmployees(), seedEmployees)
})

test('loadEmployees: дутуу мөрийг алгасаж, хоосон талбарыг нөхнө', () => {
  const minimal = { ...valid, id: 'b' }
  delete minimal.department
  delete minimal.salary
  store.set(STORAGE_KEY, JSON.stringify([{ id: 'x', firstName: 'Дутуу' }, null, minimal]))
  assert.deepEqual(loadEmployees(), [
    { ...minimal, department: '', salary: null, status: 'active', endDate: '' },
  ])
})

test('parseBackup: нөөц файлыг уншиж, эвдэрсэн мөрийг тоолно', () => {
  const good = { ...valid, id: 'a' }
  const result = parseBackup(backupJSON([good, { id: 'bad' }]))
  assert.deepEqual(result.employees, [{ ...good, status: 'active', endDate: '' }])
  assert.equal(result.skipped, 1)
  assert.match(parseBackup('{эвдэрсэн').error, /JSON/)
  assert.match(parseBackup('{"a":1}').error, /олдсонгүй/)
  assert.equal(parseBackup(JSON.stringify([good])).employees.length, 1)
})

test('sanitizeEmployees: ижил id эсвэл имэйлтэй мөрийг хасна', () => {
  const a = { ...valid, id: 'a' }
  const result = sanitizeEmployees([a, { ...valid, id: 'a', email: 'x@example.com' }, { ...valid, id: 'c' }])
  assert.deepEqual(
    result.map((e) => e.id),
    ['a'],
  )
})

test('parseBackup: түүхийг хамт сэргээнэ; хуучин нөөцөд түүх байхгүй', () => {
  const history = [
    { id: '1', at: '2026-01-01T00:00:00Z', action: 'add', text: 'Номин нэмэгдлээ', details: [] },
  ]
  assert.deepEqual(parseBackup(backupJSON([{ ...valid, id: 'a' }], history)).history, history)
  assert.equal(parseBackup(JSON.stringify({ employees: [{ ...valid, id: 'a' }] })).history, null)
})

const { pageList } = await import('../src/lib/pages.js')

test('pageList: хуудас олон бол завсрыг "…"-ээр', () => {
  assert.deepEqual(pageList(1, 2), [1, 2])
  assert.deepEqual(pageList(1, 20), [1, 2, '…', 20])
  assert.deepEqual(pageList(10, 20), [1, '…', 9, 10, 11, '…', 20])
  assert.deepEqual(pageList(3, 5), [1, 2, 3, 4, 5])
})

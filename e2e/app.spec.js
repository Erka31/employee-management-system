import { expect, test } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'

// Жишээ өгөгдөл: 14 ажилтан, хуудас бүрт 10
const rows = (page) => page.locator('tbody tr:not(.off-page)')
const field = (page, label) => page.getByLabel(label, { exact: true })
const openMenu = async (page) => page.getByText('Өгөгдөл', { exact: true }).click()

async function fillForm(page, values) {
  for (const [label, value] of Object.entries(values)) await field(page, label).fill(value)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('жагсаалт, хуудаслалт, статистик', async ({ page }) => {
  await expect(rows(page)).toHaveCount(10)
  await expect(page.locator('.pagination p')).toHaveText('1–10 / 14')
  await page.getByRole('button', { name: '2-р хуудас' }).click()
  await expect(rows(page)).toHaveCount(4)
  await expect(page.locator('.stats')).toContainText('13 нь одоо ажиллаж байна')
})

test('ажилтан нэмэх: буруу утгыг бичихэд нь хаяж, алдааг харуулна', async ({ page, isMobile }) => {
  await page.getByRole('button', { name: 'Ажилтан нэмэх' }).first().click()
  await page.getByRole('button', { name: 'Нэмэх', exact: true }).click()
  await expect(page.locator('#lastName-error')).toHaveText('Овгоо оруулна уу')

  await field(page, 'Овог').pressSequentially('Ганбат123')
  await expect(field(page, 'Овог')).toHaveValue('Ганбат')
  await field(page, 'Утас').pressSequentially('99ab112233999')
  await expect(field(page, 'Утас')).toHaveValue('99112233')
  await field(page, 'Ажилд орсон огноо').pressSequentially('20240115')
  await expect(field(page, 'Ажилд орсон огноо')).toHaveValue('2024.01.15')
  await fillForm(page, { Нэр: 'Сарнай', 'Албан тушаал': 'дизайнер', Имэйл: 'sarnai@example.com' })
  await page.getByRole('button', { name: 'Нэмэх', exact: true }).click()

  await expect(page.locator('.toast')).toContainText('Сарнай: бүртгэлд нэмлээ')
  await expect(page.locator('.stats dd').first()).toHaveText('15')
  // "дизайнер" нь бүртгэлтэй "Дизайнер"-тэй нэгдэнэ
  const row = page.locator('tr', { hasText: 'Сарнай' })
  await expect(row.locator('.pill')).toHaveText('Дизайнер')
  if (!isMobile) await expect(page.locator('.positions')).not.toContainText('дизайнер')
})

test('давхардсан имэйл, утсыг хүлээж авахгүй', async ({ page }) => {
  await page.getByRole('button', { name: 'Ажилтан нэмэх' }).first().click()
  await fillForm(page, {
    Овог: 'Бат',
    Нэр: 'Дорж',
    'Албан тушаал': 'Нярав',
    Утас: '99000001',
    Имэйл: 'nomin@example.com',
    'Ажилд орсон огноо': '20240101',
  })
  await page.getByRole('button', { name: 'Нэмэх', exact: true }).click()
  await expect(page.locator('#phone-error')).toContainText('бүртгэлтэй')
  await expect(page.locator('#email-error')).toContainText('бүртгэлтэй')
})

test('засах: өөрчлөлт түүхэнд бүртгэгдэнэ', async ({ page }) => {
  await page.getByRole('button', { name: 'Батболд Номин: засах' }).click()
  await field(page, 'Цалин, ₮ (заавал биш)').fill('4000000')
  await page.getByRole('button', { name: 'Хадгалах' }).click()
  await openMenu(page)
  await page.getByRole('button', { name: 'Өөрчлөлтийн түүх' }).click()
  await expect(page.locator('.history')).toContainText('цалин: 3,800,000 ₮ → 4,000,000 ₮')
})

test('ажлаас гарсан төлөвт гарсан огноо заавал', async ({ page }) => {
  await page.getByRole('button', { name: 'Батболд Номин: засах' }).click()
  await page.locator('#status').selectOption('ended')
  await page.getByRole('button', { name: 'Хадгалах' }).click()
  await expect(page.locator('#endDate-error')).toHaveText('Ажлаас гарсан огноог сонгоно уу')
  await field(page, 'Ажлаас гарсан огноо').pressSequentially('20250101')
  await page.getByRole('button', { name: 'Хадгалах' }).click()
  await expect(page.locator('.stats')).toContainText('12 нь одоо ажиллаж байна')
})

test('устгаад буцаах; олноор устгах', async ({ page }) => {
  await page.getByRole('button', { name: 'Цогт Ирмүүн: устгах' }).click()
  await page.getByRole('button', { name: 'Устгах', exact: true }).click()
  await expect(page.locator('.stats dd').first()).toHaveText('13')
  await page.getByRole('button', { name: 'Буцаах' }).click()
  await expect(page.locator('.stats dd').first()).toHaveText('14')

  await page.getByRole('checkbox', { name: 'Цогт Ирмүүн: сонгох' }).check()
  await page.getByRole('checkbox', { name: 'Батболд Номин: сонгох' }).check()
  await expect(page.locator('.bulk')).toContainText('2 ажилтан сонгосон')
  await page.getByRole('button', { name: 'Сонгосныг устгах' }).click()
  await page.getByRole('button', { name: 'Устгах', exact: true }).click()
  await expect(page.locator('.stats dd').first()).toHaveText('12')
})

test('хайлт: нэр, утас, имэйлээр; шүүлт', async ({ page, isMobile }) => {
  const search = page.getByRole('searchbox')
  await search.fill('9900 0009')
  await expect(rows(page)).toHaveCount(1)
  await search.fill('KHULAN@')
  await expect(rows(page)).toContainText('Хулан')
  await search.fill('')
  await page.getByLabel('Хэлтсээр шүүх').selectOption('Технологи')
  await expect(rows(page)).toHaveCount(5)
  await page.getByLabel('Цалингийн доод хэмжээ').fill('3000000')
  await expect(page.getByLabel('Цалингийн доод хэмжээ')).toHaveValue('3,000,000')
  await expect(rows(page)).toHaveCount(2)
  await page.getByRole('button', { name: 'Шүүлт цэвэрлэх' }).first().click()
  if (!isMobile) {
    await page.getByRole('button', { name: /^Цалин/ }).click()
    await page.getByRole('button', { name: /^Цалин/ }).click()
    await expect(rows(page).first()).toContainText('Батжаргал')
  }
})

test('календарь: гарын сумаар сонгоно, Esc зөвхөн календарийг хаана', async ({ page }) => {
  await page.getByRole('button', { name: 'Ажилтан нэмэх' }).first().click()
  await field(page, 'Ажилд орсон огноо').pressSequentially('20230313')
  await page.getByRole('button', { name: 'Календараас сонгох' }).click()
  await expect(page.locator('.calendar [data-date="2023-03-13"]')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(field(page, 'Ажилд орсон огноо')).toHaveValue('2023.03.21')
  await page.getByRole('button', { name: 'Календараас сонгох' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('.calendar')).toHaveCount(0)
  await expect(page.locator('dialog[open]')).toHaveCount(1)
})

test('CSV татаад буцааж оруулна; шинэ тушаалыг харуулна', async ({ page }, testInfo) => {
  await openMenu(page)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Жагсаалтыг CSV-ээр татах' }).click(),
  ])
  const csv = readFileSync(await download.path(), 'utf8')
  expect(csv.split('\r\n')).toHaveLength(15)

  const file = testInfo.outputPath('new.csv')
  writeFileSync(
    file,
    'Овог,Нэр,Албан тушаал,Хэлтэс,Утас,Имэйл,Ажилд орсон\n' +
      'Болд,Анар,Жолооч,Захиргаа,88887777,anar@example.com,2024.05.06\n' +
      'Дорж,,Нярав,,99,bad,2024-01-01\n',
  )
  await openMenu(page)
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'CSV-ээс ажилтан оруулах…' }).click(),
  ])
  await chooser.setFiles(file)
  await expect(page.locator('dialog[open]')).toContainText('Шинэ албан тушаал: Жолооч')
  await expect(page.locator('dialog[open]')).toContainText('3-р мөр')
  await page.getByRole('button', { name: '1 ажилтан нэмэх' }).click()
  await expect(page.locator('.stats dd').first()).toHaveText('15')
  await page.getByRole('button', { name: 'Буцаах' }).click()
  await expect(page.locator('.stats dd').first()).toHaveText('14')
})

test('нөөцлөөд сэргээнэ; сэргээснийг буцаана', async ({ page }) => {
  await openMenu(page)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Нөөц хуулбар татах (JSON)' }).click(),
  ])
  const backup = await download.path()
  await page.getByRole('button', { name: 'Цогт Ирмүүн: устгах' }).click()
  await page.getByRole('button', { name: 'Устгах', exact: true }).click()
  await expect(page.locator('.stats dd').first()).toHaveText('13')

  await openMenu(page)
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Нөөцөөс сэргээх…' }).click(),
  ])
  await chooser.setFiles(backup)
  await page.getByRole('button', { name: 'Солих' }).click()
  await expect(page.locator('.stats dd').first()).toHaveText('14')
  await page.getByRole('button', { name: 'Буцаах' }).click()
  await expect(page.locator('.stats dd').first()).toHaveText('13')
})

test('харанхуй горим хадгалагдана; өгөгдөл дахин ачаалахад үлдэнэ', async ({ page }) => {
  await page.getByRole('button', { name: 'Харанхуй горим руу шилжих' }).click()
  await page.getByRole('button', { name: 'Цогт Ирмүүн: устгах' }).click()
  await page.getByRole('button', { name: 'Устгах', exact: true }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('.stats dd').first()).toHaveText('13')
})

test('хуудас хажуу тийш хальж гарахгүй', async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

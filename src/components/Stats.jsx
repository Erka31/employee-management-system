import { formatSalary, summarize } from '../lib/employee.js'

// Харагдаж буй жагсаалтын үзүүлэлт: шүүлт, хайлт өөрчлөгдөхөд дагаж шинэчлэгдэнэ.
// Цалин, ажилласан жил нь ажлаас гарсан ажилтныг тооцохгүй.
export default function Stats({ employees }) {
  const { count, current, payroll, averageSalary, averageYears } = summarize(employees)
  const items = [
    ['Ажилтан', `${count}`, current < count ? `${current} нь одоо ажиллаж байна` : null],
    ['Дундаж цалин', averageSalary === null ? '—' : formatSalary(averageSalary)],
    ['Сарын цалингийн сан', formatSalary(payroll)],
    ['Дундаж ажилласан', averageYears === null ? '—' : `${averageYears.toFixed(1)} жил`],
  ]
  return (
    <dl className="stats" aria-live="polite">
      {items.map(([label, value, note]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
          {note && <dd className="stats-note">{note}</dd>}
        </div>
      ))}
    </dl>
  )
}

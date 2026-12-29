import { formatSalary, summarize } from '../lib/employee.js'

// Харагдаж буй жагсаалтын үзүүлэлт: шүүлт, хайлт өөрчлөгдөхөд дагаж шинэчлэгдэнэ
export default function Stats({ employees }) {
  const { count, payroll, averageSalary, averageYears } = summarize(employees)
  const items = [
    ['Ажилтан', `${count}`],
    ['Дундаж цалин', averageSalary === null ? '—' : formatSalary(averageSalary)],
    ['Сарын цалингийн сан', formatSalary(payroll)],
    ['Дундаж ажилласан', averageYears === null ? '—' : `${averageYears.toFixed(1)} жил`],
  ]
  return (
    <dl className="stats" aria-live="polite">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

import { useState } from 'react'
import { byDepartment, formatSalary } from '../lib/employee.js'

const METRICS = {
  count: { label: 'Ажилтан', value: (d) => d.count, format: (d) => `${d.count} ажилтан` },
  salary: {
    label: 'Дундаж цалин',
    value: (d) => d.averageSalary,
    format: (d) => formatSalary(d.averageSalary),
  },
}

// Хэлтэс бүрийн хэвтээ багана. Нэг хэмжигдэхүүнийг товчоор сольж харуулна (хоёр тэнхлэг холихгүй).
export default function DepartmentChart({ employees }) {
  const [metric, setMetric] = useState('count')
  const { value, format } = METRICS[metric]
  const rows = byDepartment(employees)
    .filter((d) => value(d) != null)
    .sort((a, b) => value(b) - value(a) || a.name.localeCompare(b.name, 'mn'))
  if (rows.length === 0) return null
  const max = Math.max(...rows.map(value))
  const other = metric === 'count' ? METRICS.salary : METRICS.count

  return (
    <section className="chart" aria-labelledby="chart-title">
      <div className="chart-head">
        <h3 id="chart-title">Хэлтсээр</h3>
        <div className="segmented" role="group" aria-label="Харуулах үзүүлэлт">
          {Object.entries(METRICS).map(([key, { label }]) => (
            <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <ul className="bars">
        {rows.map((d) => (
          <li key={d.name}>
            <span className="bar-label">{d.name}</span>
            <span className="bar-track" aria-hidden="true">
              <span className="bar" style={{ width: `${(value(d) / max) * 100}%` }} />
            </span>
            <span className="bar-value">
              {format(d)}
              {/* Хулгана аваачихад нөгөө үзүүлэлтийг нэмж харуулна */}
              {other.value(d) != null && <span className="bar-extra"> · {other.format(d)}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

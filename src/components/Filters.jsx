import { STATUSES, inputFilters } from '../lib/employee.js'

// 2500000 → 2,500,000; хадгалах утга нь цифр хэвээр
const withCommas = (digits) => digits.replace(/\B(?=(\d{3})+$)/g, ',')

export default function Filters({ filters, departments, active, onSet, onClear }) {
  return (
    <div className="filters">
      <label className="control">
        <span>Хэлтэс</span>
        <select
          aria-label="Хэлтсээр шүүх"
          value={filters.department}
          onChange={(event) => onSet('department', event.target.value)}
        >
          <option value="">Бүгд</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </label>
      <div className="control salary-range" role="group" aria-labelledby="salary-label">
        <span id="salary-label">Цалин, ₮</span>
        <input
          inputMode="numeric"
          aria-label="Цалингийн доод хэмжээ"
          placeholder="доод"
          value={withCommas(filters.minSalary)}
          onChange={(event) => onSet('minSalary', inputFilters.salary(event.target.value))}
        />
        <span aria-hidden="true">–</span>
        <input
          inputMode="numeric"
          aria-label="Цалингийн дээд хэмжээ"
          placeholder="дээд"
          value={withCommas(filters.maxSalary)}
          onChange={(event) => onSet('maxSalary', inputFilters.salary(event.target.value))}
        />
      </div>
      <label className="control">
        <span>Төлөв</span>
        <select
          aria-label="Төлөвөөр шүүх"
          value={filters.status}
          onChange={(event) => onSet('status', event.target.value)}
        >
          <option value="">Бүгд</option>
          {Object.entries(STATUSES).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {active && (
        <button type="button" className="link-button" onClick={onClear}>
          Шүүлт цэвэрлэх
        </button>
      )}
    </div>
  )
}

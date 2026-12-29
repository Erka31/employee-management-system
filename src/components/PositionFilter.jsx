import { positionHue } from '../lib/employee.js'

// Албан тушаалын шүүлт. Зураасны урт нь нийт ажилтанд эзлэх хувь.
export default function PositionFilter({ positions, total, selected, onSelect }) {
  const items = [{ name: '', label: 'Бүх ажилтан', count: total }, ...positions]

  return (
    <nav className="positions" aria-label="Албан тушаалаар шүүх">
      <h2>Албан тушаал</h2>
      <ul>
        {items.map(({ name, label, count }) => (
          <li key={name} style={name ? { '--hue': positionHue(name) } : undefined}>
            <button type="button" aria-pressed={selected === name} onClick={() => onSelect(name)}>
              <span>{label ?? name}</span>
              <span className="count">{count}</span>
              <span
                className="share"
                aria-hidden="true"
                style={{ width: `${total ? (count / total) * 100 : 0}%` }}
              />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

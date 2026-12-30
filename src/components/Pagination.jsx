import { pageList } from '../lib/pages.js'

// Хуудаслалт. Нэг хуудастай бол юу ч харуулахгүй.
export default function Pagination({ page, pageCount, total, pageSize, onPage }) {
  if (pageCount < 2) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)
  return (
    <nav className="pagination" aria-label="Хуудаслалт">
      <p>
        {from}–{to} / {total}
      </p>
      <div>
        <button type="button" onClick={() => onPage(page - 1)} disabled={page === 1}>
          Өмнөх
        </button>
        {pageList(page, pageCount).map((n, i) =>
          n === '…' ? (
            <span key={`gap-${i}`} className="gap" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              onClick={() => onPage(n)}
              aria-current={n === page ? 'page' : undefined}
              aria-label={`${n}-р хуудас`}
            >
              {n}
            </button>
          ),
        )}
        <button type="button" onClick={() => onPage(page + 1)} disabled={page === pageCount}>
          Дараах
        </button>
      </div>
    </nav>
  )
}

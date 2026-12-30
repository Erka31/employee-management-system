import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { formatDate, isRealDate, today, typeDate } from '../lib/employee.js'

const WEEKDAYS = ['Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя', 'Ня']
const POPOVER = { width: 304, height: 376 }

const pad = (n) => String(n).padStart(2, '0')
const toIso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`
const parts = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return { y, m: m - 1, d }
}
const addDays = (iso, n) => {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + n)
  return date.toISOString().slice(0, 10)
}
// Сар солиход өдрийг тухайн сарын сүүлийн өдрөөр хязгаарлана (1-р сарын 31 → 2-р сарын 28)
const setMonth = (iso, y, m) => {
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  const first = new Date(Date.UTC(y, m, 1))
  return toIso(first.getUTCFullYear(), first.getUTCMonth(), Math.min(parts(iso).d, last))
}

// Гараар бичих эсвэл календараас сонгох огнооны талбар. value: ISO эсвэл дутуу бичсэн текст.
export default function DateField({ id, name, value, onChange, min, max, invalid, describedBy }) {
  const [open, setOpen] = useState(false)
  const [focused, setFocused] = useState('')
  const [position, setPosition] = useState(null)
  const inputRef = useRef(null)
  const buttonRef = useRef(null)
  const popoverRef = useRef(null)
  const moveFocus = useRef(false)
  // Цэг автоматаар нэмэгдэхэд курсор төгсгөл рүү үсрэхгүйн тулд хэддэх цифрийн ард байсныг санана
  const caretDigits = useRef(null)
  const tabbing = useRef(false)

  useLayoutEffect(() => {
    if (caretDigits.current === null) return
    const input = inputRef.current
    let pos = 0
    for (let digits = 0; pos < input.value.length && digits < caretDigits.current; pos++) {
      if (/\d/.test(input.value[pos])) digits++
    }
    input.setSelectionRange(pos, pos)
    caretDigits.current = null
  })

  function handleInput(event) {
    const { value: raw, selectionStart } = event.target
    caretDigits.current = raw.slice(0, selectionStart).replace(/\D/g, '').length
    onChange(typeDate(raw))
  }

  const clamp = (iso) => (iso < min ? min : iso > max ? max : iso)
  const selected = isRealDate(value) ? value : ''

  function openCalendar() {
    const rect = inputRef.current.getBoundingClientRect()
    const below = rect.bottom + 6 + POPOVER.height <= window.innerHeight
    setPosition({
      top: below ? rect.bottom + 6 : Math.max(8, rect.top - 6 - POPOVER.height),
      left: Math.max(8, Math.min(rect.left, window.innerWidth - POPOVER.width - 8)),
    })
    setFocused(clamp(selected || today()))
    moveFocus.current = true
    setOpen(true)
  }

  function close(returnFocus) {
    setOpen(false)
    if (returnFocus) buttonRef.current?.focus()
  }

  function pick(iso) {
    onChange(iso)
    setOpen(false)
    inputRef.current.focus()
  }

  // Гарын сумаар шилжихэд тухайн өдөр рүү фокус шилжүүлнэ
  useEffect(() => {
    if (!open || !moveFocus.current) return
    moveFocus.current = false
    popoverRef.current?.querySelector(`[data-date="${focused}"]`)?.focus()
  }, [open, focused])

  // Гадна дарах, гүйлгэх, цонхны хэмжээ өөрчлөгдөхөд хаана
  useEffect(() => {
    if (!open) return
    const outside = (event) => {
      if (!popoverRef.current?.contains(event.target) && !buttonRef.current?.contains(event.target))
        close(false)
    }
    const dismiss = (event) => {
      if (!popoverRef.current?.contains(event.target)) close(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('scroll', dismiss, true)
    window.addEventListener('resize', dismiss)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('scroll', dismiss, true)
      window.removeEventListener('resize', dismiss)
    }
  }, [open])

  function move(iso) {
    moveFocus.current = true
    setFocused(clamp(iso))
  }

  function onKeyDown(event) {
    // Tab дарж календараас гарвал хаана (onBlur-д шалгана). Зөвхөн Tab-аар: Safari дарсан
    // товч руу фокус шилжүүлдэггүй тул хулганаар өдөр сонгоход blur-ээр хаавал сонголт алдагдана.
    if (event.key === 'Tab') {
      tabbing.current = true
      return
    }
    if (event.key === 'Escape') {
      // <dialog> бүхэлдээ хаагдахаас сэргийлнэ
      event.preventDefault()
      event.stopPropagation()
      close(true)
      return
    }
    if (!event.target.dataset.date) return
    const { y, m } = parts(focused)
    const steps = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      PageUp: () => setMonth(focused, y, m - 1),
      PageDown: () => setMonth(focused, y, m + 1),
    }
    if (steps[event.key]) {
      event.preventDefault()
      move(steps[event.key]())
    }
  }

  const view = focused ? parts(focused) : null
  const minYear = Number(min.slice(0, 4))
  const maxYear = Number(max.slice(0, 4))

  return (
    <div className="date-field">
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="2023.03.13"
        maxLength={10}
        value={isRealDate(value) ? formatDate(value) : value}
        onChange={handleInput}
        aria-invalid={invalid}
        aria-describedby={describedBy}
      />
      <button
        ref={buttonRef}
        type="button"
        className="date-button"
        onClick={() => (open ? close(false) : openCalendar())}
        aria-label="Календараас сонгох"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {open && view && (
        <div
          ref={popoverRef}
          className="calendar"
          role="dialog"
          aria-label="Огноо сонгох"
          style={position}
          onKeyDown={onKeyDown}
          onBlur={(event) => {
            if (tabbing.current && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
            tabbing.current = false
          }}
        >
          <div className="calendar-head">
            <button
              type="button"
              className="calendar-nav"
              onClick={() => move(setMonth(focused, view.y, view.m - 1))}
              disabled={toIso(view.y, view.m, 1) <= min}
              aria-label="Өмнөх сар"
            >
              ‹
            </button>
            <select
              aria-label="Сар"
              value={view.m}
              onChange={(event) => setFocused(clamp(setMonth(focused, view.y, Number(event.target.value))))}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i}>
                  {i + 1}-р сар
                </option>
              ))}
            </select>
            <select
              aria-label="Он"
              value={view.y}
              onChange={(event) => setFocused(clamp(setMonth(focused, Number(event.target.value), view.m)))}
            >
              {Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="calendar-nav"
              onClick={() => move(setMonth(focused, view.y, view.m + 1))}
              disabled={toIso(view.y, view.m + 1, 1) > max}
              aria-label="Дараах сар"
            >
              ›
            </button>
          </div>

          <div className="calendar-grid">
            {WEEKDAYS.map((w) => (
              <span key={w} className="weekday" aria-hidden="true">
                {w}
              </span>
            ))}
            {/* Сарын эхний өдөр хүртэлх хоосон нүд (Даваа гарагаас эхэлнэ) */}
            {Array.from({ length: (new Date(Date.UTC(view.y, view.m, 1)).getUTCDay() + 6) % 7 }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {Array.from({ length: new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate() }, (_, i) => {
              const iso = toIso(view.y, view.m, i + 1)
              return (
                <button
                  key={iso}
                  type="button"
                  data-date={iso}
                  tabIndex={iso === focused ? 0 : -1}
                  disabled={iso < min || iso > max}
                  aria-pressed={iso === selected}
                  aria-current={iso === today() ? 'date' : undefined}
                  aria-label={`${view.y} оны ${view.m + 1}-р сарын ${i + 1}`}
                  onClick={() => pick(iso)}
                  onFocus={() => setFocused(iso)}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>

          <div className="calendar-foot">
            <button type="button" className="link-button" onClick={() => pick(clamp(today()))}>
              Өнөөдөр
            </button>
            {selected && (
              <button type="button" className="link-button muted" onClick={() => pick('')}>
                Арилгах
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

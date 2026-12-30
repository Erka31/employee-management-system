import { useState } from 'react'

const EMPTY = { query: '', position: '', department: '', status: '', minSalary: '', maxSalary: '' }

// Хайлт, шүүлт, эрэмбэ. Шүүлт өөрчлөгдөхөд хуудаслалтыг эхэнд нь буцаахын тулд onChange дуудна.
export function useFilters(onChange) {
  const [filters, setFilters] = useState(EMPTY)
  const [sort, setSortState] = useState({ key: 'name', dir: 'asc' })

  const set = (name, value) => {
    setFilters((f) => ({ ...f, [name]: value }))
    onChange()
  }

  const setSort = (next) => {
    setSortState(next)
    onChange()
  }

  // Ижил баганыг дахин дарвал чиглэл солино
  const toggleSort = (key) => setSort({ key, dir: sort.key === key && sort.dir === 'asc' ? 'desc' : 'asc' })

  const clear = () => {
    setFilters(EMPTY)
    onChange()
  }

  const active = Object.values(filters).some(Boolean)

  return { filters, set, sort, setSort, toggleSort, clear, active }
}

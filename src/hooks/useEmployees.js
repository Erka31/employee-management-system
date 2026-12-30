import { useEffect, useRef, useState } from 'react'
import { STORAGE_KEY, loadEmployees, saveEmployees } from '../lib/storage.js'

export const conflicts = (employee, list) =>
  list.some((e) => e.id === employee.id || e.email === employee.email || e.phone === employee.phone)

export const createId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

// CRUD үйлдлүүд. Өөрчлөлт бүрийг тэр дор нь localStorage-д хадгална.
export function useEmployees() {
  const [employees, setEmployees] = useState(loadEmployees)
  const [saved, setSaved] = useState(true)
  // Хамгийн сүүлийн жагсаалт: "Буцаах" зэрэг хожим дуудагдах функц хуучин жагсаалт дээр ажиллахгүй
  const current = useRef(employees)

  const commit = (change) => {
    const next = change(current.current)
    current.current = next
    setEmployees(next)
    setSaved(saveEmployees(next))
  }

  // Өөр табд хийсэн өөрчлөлтийг энэ табд харуулна
  useEffect(() => {
    const sync = (event) => {
      if (event.key !== STORAGE_KEY) return
      current.current = loadEmployees()
      setEmployees(current.current)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const addEmployee = (data) => commit((list) => [...list, { ...data, id: createId() }])

  // CSV-ээс оруулахад
  const addEmployees = (items) =>
    commit((list) => [...list, ...items.map((data) => ({ ...data, id: data.id ?? createId() }))])

  // Нөөцөөс сэргээхэд бүх жагсаалтыг солино
  const replaceEmployees = (items) => commit(() => items)

  const updateEmployee = (id, data) =>
    commit((list) => list.map((e) => (e.id === id ? { ...e, ...data } : e)))

  const deleteEmployees = (ids) => commit((list) => list.filter((e) => !ids.includes(e.id)))

  // Устгасныг буцаахад хуучин id-тай нь сэргээнэ. Энэ хооронд ижил id, имэйл, утастай
  // ажилтан нэмэгдсэн бол давхардуулахгүй алгасна. Сэргээсэн ажилтнуудыг буцаана.
  const restoreEmployees = (removed) => {
    const restorable = removed.filter((r) => !conflicts(r, current.current))
    commit((list) => [...list, ...restorable])
    return restorable
  }

  return {
    employees,
    saved,
    addEmployee,
    addEmployees,
    replaceEmployees,
    updateEmployee,
    deleteEmployees,
    restoreEmployees,
  }
}

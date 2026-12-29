import { useEffect, useState } from 'react'
import { STORAGE_KEY, loadEmployees, saveEmployees } from '../lib/storage.js'

const createId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

// CRUD үйлдлүүд. Жагсаалт өөрчлөгдөх бүрт localStorage-д хадгална.
export function useEmployees() {
  const [employees, setEmployees] = useState(loadEmployees)
  const [saved, setSaved] = useState(true)

  useEffect(() => {
    setSaved(saveEmployees(employees))
  }, [employees])

  // Өөр табд хийсэн өөрчлөлтийг энэ табд харуулна
  useEffect(() => {
    const sync = (event) => {
      if (event.key === STORAGE_KEY) setEmployees(loadEmployees())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const addEmployee = (data) => setEmployees((list) => [...list, { ...data, id: createId() }])

  // CSV-ээс оруулахад
  const addEmployees = (items) =>
    setEmployees((list) => [...list, ...items.map((data) => ({ ...data, id: createId() }))])

  // Нөөцөөс сэргээхэд бүх жагсаалтыг солино
  const replaceEmployees = (items) => setEmployees(items)

  const updateEmployee = (id, data) =>
    setEmployees((list) => list.map((e) => (e.id === id ? { ...e, ...data } : e)))

  const deleteEmployees = (ids) => setEmployees((list) => list.filter((e) => !ids.includes(e.id)))

  // Устгасныг буцаахад хуучин id-тай нь сэргээнэ
  const restoreEmployees = (removed) => setEmployees((list) => [...list, ...removed])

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

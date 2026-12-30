import { useEffect, useState } from 'react'
import { assignHues } from '../lib/employee.js'

const HUES_KEY = 'ems.hues'

const load = () => {
  try {
    const data = JSON.parse(localStorage.getItem(HUES_KEY) ?? '{}')
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {}
  } catch {
    return {}
  }
}

// Тушаал бүрийн өнгө. Нэг удаа оноосон өнгийг хадгалж, шинэ тушаал нэмэгдэхэд хуучныг солихгүй.
export function usePositionHues(names) {
  const [stored, setStored] = useState(load)
  const hues = assignHues(names, stored)
  const key = JSON.stringify(hues)

  useEffect(() => {
    // Устгагдсан тушаалын өнгийг ч хадгална: тэр тушаал буцаж ирвэл ижил өнгөтэй байна
    const merged = { ...stored, ...JSON.parse(key) }
    if (JSON.stringify(merged) === JSON.stringify(stored)) return
    // Шинэ тушаал гарч ирэхэд л нэг удаа ажиллана: оноосон өнгийг state, localStorage хоёуланд
    // нь бичиж, дараагийн шинэ тушаал нэмэгдэхэд энэ өнгө өөрчлөгдөхгүй байлгана.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStored(merged)
    try {
      localStorage.setItem(HUES_KEY, JSON.stringify(merged))
    } catch {
      // хадгалж чадахгүй бол зөвхөн энэ удаад
    }
  }, [key, stored])

  return hues
}

// Эхний, сүүлийн, одоогийн хуудас болон хажуугийнх нь; завсрыг "…"-ээр
export function pageList(page, pageCount) {
  const show = new Set([1, pageCount, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pageCount))
  const sorted = [...show].sort((a, b) => a - b)
  return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1] > 1 ? ['…', n] : [n]))
}

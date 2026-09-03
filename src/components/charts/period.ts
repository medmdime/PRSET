import { subMonths } from 'date-fns'

export type Period = '8S' | '3M' | '6M' | '1A' | 'all'
export const PERIODS: Period[] = ['8S', '3M', '6M', '1A', 'all']

export function periodStart(period: Period, now: number = Date.now()): number | null {
  if (period === 'all') return null
  if (period === '8S') return now - 8 * 7 * 86400000
  if (period === '3M') return subMonths(new Date(now), 3).getTime()
  if (period === '6M') return subMonths(new Date(now), 6).getTime()
  if (period === '1A') return subMonths(new Date(now), 12).getTime()
  return null
}

export function periodLabel(p: Period): string {
  return `charts.period.${p}`
}

export function xTicks(points: { t: number }[], max = 3): number[] {
  if (points.length <= max) return points.map((_, i) => i)
  const step = (points.length - 1) / (max - 1)
  const out: number[] = []
  for (let i = 0; i < max; i++) out.push(Math.round(i * step))
  return out
}

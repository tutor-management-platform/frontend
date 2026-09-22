import type { MaterialCategoryColor } from './types'

export const CATEGORY_COLORS: readonly MaterialCategoryColor[] = [
  'SLATE',
  'RED',
  'AMBER',
  'GREEN',
  'TEAL',
  'BLUE',
  'VIOLET',
  'PINK',
]

const DOTS: Record<MaterialCategoryColor, string> = {
  SLATE: 'bg-category-slate',
  RED: 'bg-category-red',
  AMBER: 'bg-category-amber',
  GREEN: 'bg-category-green',
  TEAL: 'bg-category-teal',
  BLUE: 'bg-category-blue',
  VIOLET: 'bg-category-violet',
  PINK: 'bg-category-pink',
}

const TINTS: Record<MaterialCategoryColor, string> = {
  SLATE: 'bg-category-slate/10 text-category-slate',
  RED: 'bg-category-red/10 text-category-red',
  AMBER: 'bg-category-amber/10 text-category-amber',
  GREEN: 'bg-category-green/10 text-category-green',
  TEAL: 'bg-category-teal/10 text-category-teal',
  BLUE: 'bg-category-blue/10 text-category-blue',
  VIOLET: 'bg-category-violet/10 text-category-violet',
  PINK: 'bg-category-pink/10 text-category-pink',
}

export function categoryDotClass(color: MaterialCategoryColor): string {
  return DOTS[color]
}

export function categoryColorVar(color: MaterialCategoryColor): string {
  return `var(--category-${color.toLowerCase()})`
}

export function categoryTintClass(color: MaterialCategoryColor): string {
  return TINTS[color]
}

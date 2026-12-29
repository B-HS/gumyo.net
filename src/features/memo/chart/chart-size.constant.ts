import type { MemoChart } from '@entities/memo/database/database.schema'

export const PLOT_HEIGHT_CLASS = { small: 'h-40', medium: 'h-64', large: 'h-96' } as const satisfies Record<MemoChart['height'], string>

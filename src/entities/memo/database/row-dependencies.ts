import { listProperties } from '@entities/memo/database/database-parts'
import type { MemoSource } from '@entities/memo/database/database.schema'
import type { RowBar } from '@entities/memo/database/row-bars'
import { readRelatedIds, readRowValue } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** Tells which rows have to be done before a row, or `null` when a source does not say so. */
export const createBlockerReader = (source: MemoSource): ((page: MemoPage) => readonly string[]) | null => {
    const relation = listProperties(source).find(({ id, type }) => type === 'relation' && id === source.settings.dependencies?.relationId)
    return relation === undefined ? null : (page) => readRelatedIds(readRowValue(page, relation))
}

/** Whether a row begins before the one that it waits for is done. */
export const isTooSoon = (waiting: Pick<RowBar, 'from'>, blocker: Pick<RowBar, 'to'>) => waiting.from <= blocker.to

type Point = { x: number; y: number }

const STUB_PX = 8

/**
 * A line of straight parts from the end of one bar to the start of another. It leaves the bar at its lower or upper edge, because the words
 * of short bars stand behind them. When the other bar begins too early, it goes around between two lines.
 */
export const createArrowPath = (from: Point, to: Point, { lineHeight, barHeight }: { lineHeight: number; barHeight: number }) => {
    const side = from.y < to.y ? 1 : -1
    const [out, back] = [from.x - STUB_PX / 2, to.x - STUB_PX]
    const edge = from.y + (side * barHeight) / 2
    if (back >= out) return `M${out} ${edge}V${to.y}H${to.x}`
    return `M${out} ${edge}V${to.y - (side * lineHeight) / 2}H${back}V${to.y}H${to.x}`
}

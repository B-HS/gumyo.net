import type { MemoDashboard, MemoRowFilter, MemoView } from '@entities/memo/database/database.schema'

export type DashboardRow = MemoDashboard['rows'][number]
export type DashboardWidget = DashboardRow['widgets'][number]
export type WidgetStep = 'back' | 'on' | 'up' | 'down'

/** Into how many parts the width of a dashboard is split. */
export const DASHBOARD_COLUMNS = 12
export const MAX_WIDGETS = 12
export const MIN_WIDTH = 3
const MAX_IN_ROW = DASHBOARD_COLUMNS / MIN_WIDTH
const NEW_WIDTH = 6
const NO_DASHBOARD: MemoDashboard = { rows: [], filters: [] }

export const getDashboard = ({ config }: Pick<MemoView, 'config'>): MemoDashboard => config.dashboard ?? NO_DASHBOARD

/** What a dashboard says for all views of a source. */
export const findSharedFilter = (dashboard: MemoDashboard, sourceId: string | null): MemoRowFilter | null =>
    dashboard.filters.find((shared) => shared.sourceId === sourceId)?.filter ?? null

export const changeSharedFilter = (dashboard: MemoDashboard, sourceId: string, filter: MemoRowFilter): MemoDashboard => ({
    ...dashboard,
    filters: [
        ...dashboard.filters.filter((shared) => shared.sourceId !== sourceId),
        ...(filter.conditions.length === 0 ? [] : [{ sourceId, filter }]),
    ],
})

const sumWidth = (widgets: readonly DashboardWidget[]) => widgets.reduce((sum, { width }) => sum + width, 0)

/** Widgets that a row has no room for go into a new one below, so that no row is wider than the dashboard. */
const settleRow = ({ widgets, ...row }: DashboardRow): readonly DashboardRow[] =>
    widgets.reduce<readonly DashboardRow[]>((rows, widget) => {
        const last = rows.at(-1)
        const fits = last !== undefined && last.widgets.length < MAX_IN_ROW && sumWidth(last.widgets) + widget.width <= DASHBOARD_COLUMNS
        if (!fits) return [...rows, { ...row, widgets: [widget] }]
        return [...rows.slice(0, -1), { ...last, widgets: [...last.widgets, widget] }]
    }, [])

const settle = (rows: readonly DashboardRow[]) => rows.flatMap(settleRow)

const appendWidget = (rows: readonly DashboardRow[], widget: DashboardWidget): readonly DashboardRow[] => {
    const last = rows.at(-1)
    const hasRoom = last !== undefined && last.widgets.length < MAX_IN_ROW && sumWidth(last.widgets) + widget.width <= DASHBOARD_COLUMNS
    if (!hasRoom) return [...rows, { height: 'medium', widgets: [widget] }]
    return [...rows.slice(0, -1), { ...last, widgets: [...last.widgets, widget] }]
}

/** Leaves out views that are gone, and puts those that have no place yet at the end. */
export const listDashboardRows = (dashboard: MemoDashboard, viewIds: readonly string[]): readonly DashboardRow[] => {
    const known = dashboard.rows.map((row) => ({ ...row, widgets: row.widgets.filter(({ viewId }) => viewIds.includes(viewId)) }))
    const placed = new Set(known.flatMap(({ widgets }) => widgets.map(({ viewId }) => viewId)))
    return viewIds
        .filter((viewId) => !placed.has(viewId))
        .reduce<readonly DashboardRow[]>(
            (rows, viewId) => appendWidget(rows, { viewId, width: NEW_WIDTH }),
            settle(known.filter(({ widgets }) => widgets.length > 0)),
        )
}

const findPlace = (rows: readonly DashboardRow[], viewId: string) => {
    const row = rows.findIndex(({ widgets }) => widgets.some((widget) => widget.viewId === viewId))
    return { row, index: rows[row]?.widgets.findIndex((widget) => widget.viewId === viewId) ?? -1 }
}

const changeRow = (rows: readonly DashboardRow[], at: number, change: (row: DashboardRow) => DashboardRow) =>
    rows.map((row, index) => (index === at ? change(row) : row))

export const resizeWidget = (rows: readonly DashboardRow[], viewId: string, width: number) =>
    settle(
        changeRow(rows, findPlace(rows, viewId).row, (row) => ({
            ...row,
            widgets: row.widgets.map((widget) => (widget.viewId === viewId ? { ...widget, width } : widget)),
        })),
    )

export const changeRowHeight = (rows: readonly DashboardRow[], viewId: string, height: DashboardRow['height']) =>
    changeRow(rows, findPlace(rows, viewId).row, (row) => ({ ...row, height }))

/** Puts a widget where another one is. That one makes room. */
export const placeWidget = (rows: readonly DashboardRow[], viewId: string, targetId: string): readonly DashboardRow[] => {
    const [from, to] = [findPlace(rows, viewId), findPlace(rows, targetId)]
    const moved = rows[from.row]?.widgets[from.index]
    if (moved === undefined || to.row < 0 || viewId === targetId) return rows
    const without = changeRow(rows, from.row, (row) => ({ ...row, widgets: row.widgets.filter((widget) => widget !== moved) }))
    const placed = changeRow(without, to.row, (row) => ({ ...row, widgets: row.widgets.toSpliced(to.index, 0, moved) }))
    return settle(placed.filter(({ widgets }) => widgets.length > 0))
}

/** One step for those who do not drag. `null` means that there is no way to go. */
export const stepWidget = (rows: readonly DashboardRow[], viewId: string, step: WidgetStep): readonly DashboardRow[] | null => {
    const { row } = findPlace(rows, viewId)
    if (step === 'up' || step === 'down') {
        const other = step === 'up' ? row - 1 : row + 1
        const [here, there] = [rows[row], rows[other]]
        if (here === undefined || there === undefined) return null
        return rows.with(row, there).with(other, here)
    }
    const order = rows.flatMap(({ widgets }) => widgets.map((widget) => widget.viewId))
    const target = order[order.indexOf(viewId) + (step === 'back' ? -1 : 1)]
    return row < 0 || target === undefined ? null : placeWidget(rows, viewId, target)
}

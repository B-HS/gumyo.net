'use client'

import {
    changeRowHeight,
    changeSharedFilter,
    type DashboardRow,
    getDashboard,
    listDashboardRows,
    placeWidget,
    resizeWidget,
    stepWidget,
    type WidgetStep,
} from '@entities/memo/database/dashboard'
import type { MemoRowFilter, MemoView } from '@entities/memo/database/database.schema'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'

/** What the user can do with where the views of a dashboard stand. */
export const useDashboardCommands = (dashboard: MemoView, widgets: readonly MemoView[]) => {
    const { changeViewConfig } = useStructureCommands()

    const saved = getDashboard(dashboard)
    const rows = listDashboardRows(
        saved,
        widgets.map(({ id }) => id),
    )
    const save = (next: readonly DashboardRow[]) => changeViewConfig(dashboard, { dashboard: { ...saved, rows: next } })

    return {
        rows,
        resize: (viewId: string, width: number) => save(resizeWidget(rows, viewId, width)),
        changeHeight: (viewId: string, height: DashboardRow['height']) => save(changeRowHeight(rows, viewId, height)),
        place: (viewId: string, targetId: string) => save(placeWidget(rows, viewId, targetId)),
        /** `null` when there is no way to go. */
        findStep: (viewId: string, step: WidgetStep) => {
            const next = stepWidget(rows, viewId, step)
            return next === null ? null : () => save(next)
        },
        changeFilter: (sourceId: string, filter: MemoRowFilter) =>
            changeViewConfig(dashboard, { dashboard: changeSharedFilter({ ...saved, rows }, sourceId, filter) }),
    }
}

export type DashboardCommands = ReturnType<typeof useDashboardCommands>

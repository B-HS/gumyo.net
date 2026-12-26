import type { DashboardTableProgress } from '@entities/rbms/dashboard/dashboard.schema'
import { DISPLAY_LAMPS, isSameDisplayLamp } from '@shared/rbms/constants/clear-lamp'

/** Counts every lamp as it is shown, highest first, with 0 for one that no chart has. */
export const countDisplayLamps = (entries: DashboardTableProgress['lamps']) =>
    DISPLAY_LAMPS.toReversed().map((displayed) => ({
        ...displayed,
        count: entries.find(({ clear, assist_grade }) => isSameDisplayLamp(displayed, { lamp: clear, assistGrade: assist_grade }))?.count ?? 0,
    }))

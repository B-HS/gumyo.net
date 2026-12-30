import { z } from 'zod'
import { activitySchema } from '@entities/rbms/activity/activity.schema'
import { chartLevelSchema, chartRefSchema } from '@entities/rbms/chart/chart-ref.schema'
import { playDaySchema } from '@entities/rbms/player/play-day.schema'
import { lampCountSchema } from '@entities/rbms/score/lamp-count.schema'
import { clearLampSchema } from '@entities/rbms/score/score.schema'
import { countSchema } from '@shared/api/api-envelope'

export const DASHBOARD_CALENDAR_DAYS = 182
export const DASHBOARD_RIVALS_LIMIT = 10
export const DASHBOARD_REPLAYS_LIMIT = 5

const DASHBOARD_GRADE_GROUPS = ['F', 'E', 'D', 'C', 'B', 'A', 'AA', 'AAA', 'MAX'] as const

const rivalOvertakeSchema = z.object({
    player: z.object({ id: z.string(), name: z.string() }),
    chart: chartRefSchema,
    ex_score: countSchema,
    your_ex_score: countSchema,
    scratch_auto: z.boolean(),
    overtaken_at: z.number().int(),
})

const dashboardTilesSchema = z.object({
    total_plays: countSchema,
    played_charts: countSchema,
    cleared_charts: countSchema,
    hard_or_better: countSchema,
    full_combo_or_better: countSchema,
    play_ms_30d: countSchema,
    active_days_30d: countSchema,
    streak_days: countSchema,
    best_streak_days: countSchema,
    this_week_plays: countSchema,
    last_played_at: z.number().int().nullable(),
})

const dashboardGradeSchema = z.object({ grade: z.enum(DASHBOARD_GRADE_GROUPS), count: countSchema })

const dashboardRankSchema = z.object({ position: z.number().int().min(1).nullable(), total_players: countSchema })

export const dashboardOverviewSchema = z.object({
    tiles: dashboardTilesSchema,
    grades: z.array(dashboardGradeSchema),
    rank: dashboardRankSchema,
})

export const dashboardCalendarSchema = z.object({
    days: z.array(playDaySchema),
    total_plays: countSchema,
    active_days: countSchema,
    streak_days: countSchema,
    best_streak_days: countSchema,
})

const dashboardLevelProgressSchema = z.object({
    level: z.string(),
    total: countSchema,
    played: countSchema,
    cleared: countSchema,
    hard_or_better: countSchema,
    lamps: z.array(lampCountSchema),
})

export const dashboardTableProgressSchema = z.object({
    table_id: z.string(),
    name: z.string(),
    symbol: z.string(),
    total: countSchema,
    played: countSchema,
    lamps: z.array(lampCountSchema),
    levels: z.array(dashboardLevelProgressSchema),
})

export const dashboardCoursesSchema = z.object({
    groups: z.array(z.object({ id: z.string(), group: z.string(), total: countSchema, played: countSchema, cleared: countSchema })),
    recent: z.array(
        z.object({ course_hash: z.string(), name: z.string(), clear: clearLampSchema, ex_score: countSchema, played_at: z.number().int() }),
    ),
})

export const dashboardRivalsSchema = z.object({
    rivals: z.array(z.object({ login_id: z.string(), name: z.string() })),
    recent: z.array(activitySchema),
    versus: z.array(z.object({ login_id: z.string(), common: countSchema, wins: countSchema, losses: countSchema, draws: countSchema })),
    overtakes: z.array(rivalOvertakeSchema),
})

export const dashboardReplaysSchema = z.object({
    replays: z.array(
        z.object({
            id: z.string(),
            created_at: z.number().int(),
            chart: chartRefSchema.omit({ artist: true }).extend({ level: chartLevelSchema }),
            clear: clearLampSchema.nullable(),
            ex_score: countSchema.nullable(),
        }),
    ),
})

export type DashboardGrade = z.infer<typeof dashboardGradeSchema>
export type DashboardOverview = z.infer<typeof dashboardOverviewSchema>
export type DashboardCalendar = z.infer<typeof dashboardCalendarSchema>
export type DashboardLevelProgress = z.infer<typeof dashboardLevelProgressSchema>
export type DashboardTableProgress = z.infer<typeof dashboardTableProgressSchema>
export type DashboardCourses = z.infer<typeof dashboardCoursesSchema>
export type DashboardRivals = z.infer<typeof dashboardRivalsSchema>
export type DashboardReplays = z.infer<typeof dashboardReplaysSchema>

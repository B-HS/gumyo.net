import { z } from 'zod'
import { activitySchema } from '@entities/rbms/activity/activity.schema'
import { assistGradeSchema, clearLampSchema } from '@entities/rbms/score/score.schema'
import { countSchema } from '@shared/api/api-envelope'

export const DASHBOARD_CALENDAR_DAYS = 182
export const DASHBOARD_RIVALS_LIMIT = 10
export const DASHBOARD_REPLAYS_LIMIT = 5

const DASHBOARD_GRADE_GROUPS = ['F', 'E', 'D', 'C', 'B', 'A', 'AA', 'AAA', 'MAX'] as const

const rivalOvertakeSchema = z.object({
    player: z.object({ id: z.string(), name: z.string() }),
    chart: z.object({ md5: z.string(), sha256: z.string(), title: z.string(), artist: z.string() }),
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

const dashboardPlayDaySchema = z.object({ date: z.string(), plays: countSchema, play_ms: countSchema })

export const dashboardCalendarSchema = z.object({
    days: z.array(dashboardPlayDaySchema),
    total_plays: countSchema,
    active_days: countSchema,
    streak_days: countSchema,
    best_streak_days: countSchema,
})

const dashboardLampCountSchema = z.object({ clear: clearLampSchema, assist_grade: assistGradeSchema, count: countSchema })

const dashboardLevelProgressSchema = z.object({
    level: z.string(),
    total: countSchema,
    played: countSchema,
    cleared: countSchema,
    hard_or_better: countSchema,
    lamps: z.array(dashboardLampCountSchema),
})

export const dashboardTableProgressSchema = z.object({
    table_id: z.string(),
    name: z.string(),
    symbol: z.string(),
    total: countSchema,
    played: countSchema,
    lamps: z.array(dashboardLampCountSchema),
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
            chart: z.object({ md5: z.string(), sha256: z.string(), title: z.string(), level: z.number().int().nullable() }),
            clear: clearLampSchema.nullable(),
            ex_score: countSchema.nullable(),
        }),
    ),
})

export type DashboardTiles = z.infer<typeof dashboardTilesSchema>
export type DashboardGrade = z.infer<typeof dashboardGradeSchema>
export type DashboardRank = z.infer<typeof dashboardRankSchema>
export type DashboardOverview = z.infer<typeof dashboardOverviewSchema>
export type DashboardCalendar = z.infer<typeof dashboardCalendarSchema>
export type DashboardCalendarDay = z.infer<typeof dashboardPlayDaySchema>
export type DashboardLevelProgress = z.infer<typeof dashboardLevelProgressSchema>
export type DashboardTableProgress = z.infer<typeof dashboardTableProgressSchema>
export type DashboardCourses = z.infer<typeof dashboardCoursesSchema>
export type DashboardRivals = z.infer<typeof dashboardRivalsSchema>
export type DashboardReplays = z.infer<typeof dashboardReplaysSchema>
export type DashboardReplay = DashboardReplays['replays'][number]

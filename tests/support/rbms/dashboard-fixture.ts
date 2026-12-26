import type { Activity } from '@entities/rbms/activity/activity.schema'
import type { AiGaugeAdvice } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.schema'
import type { AiGoal } from '@entities/rbms/ai-goal/ai-goal.schema'
import type { AiJudgeHabit } from '@entities/rbms/ai-judge-habit/ai-judge-habit.schema'
import type { AiProfile, AiWeakness } from '@entities/rbms/ai-profile/ai-profile.schema'
import type { AiRecommend } from '@entities/rbms/ai-recommend/ai-recommend.schema'
import type { AiTrainingChart, AiTrainingChartList } from '@entities/rbms/ai-training/ai-training.schema'
import type { AiWeekly } from '@entities/rbms/ai-weekly/ai-weekly.schema'
import type { AiCredential, AiUsageSummary } from '@entities/rbms/ai/ai.schema'
import type { MyDans } from '@entities/rbms/dan/dan.schema'
import type {
    DashboardCalendar,
    DashboardCourses,
    DashboardOverview,
    DashboardReplays,
    DashboardRivals,
    DashboardTableProgress,
} from '@entities/rbms/dashboard/dashboard.schema'
import type { FolderSummary } from '@entities/rbms/folder/folder.schema'
import type { PlayerPlayDays, PlayerProfile, PlayerStats } from '@entities/rbms/player/player.schema'

export const LOGIN_ID = 'alice'
export const USER_ID = 'user-alice'
export const SHA256 = 'a'.repeat(64)
export const TRAINED_SHA256 = 'd'.repeat(64)

const MD5 = 'b'.repeat(32)
const PLAYED_AT = 1_780_000_000_000
const DAY_MS = 86_400_000
const FIRST_DAY = Date.UTC(2026, 4, 6)
const CALENDAR_DAYS = 182
const PLAY_DAYS = 30
const MINUTE_MS = 60_000
const GRADES = ['F', 'E', 'D', 'C', 'B', 'A', 'AA', 'AAA', 'MAX'] as const

const getDate = (index: number) => new Date(FIRST_DAY + index * DAY_MS).toISOString().slice(0, 10)

export const overview: DashboardOverview = {
    tiles: {
        total_plays: 1234,
        played_charts: 400,
        cleared_charts: 300,
        hard_or_better: 120,
        full_combo_or_better: 40,
        play_ms_30d: 7_200_000,
        active_days_30d: 12,
        streak_days: 3,
        best_streak_days: 9,
        this_week_plays: 21,
        last_played_at: PLAYED_AT,
    },
    grades: GRADES.map((grade, index) => ({ grade, count: index + 1 })),
    rank: { position: 3, total_players: 120 },
}

export const calendar: DashboardCalendar = {
    days: Array.from({ length: CALENDAR_DAYS }, (_, index) => ({ date: getDate(index), plays: index % 12, play_ms: 0 })),
    total_plays: 992,
    active_days: 166,
    streak_days: 4,
    best_streak_days: 11,
}

export const tableProgress: DashboardTableProgress = {
    table_id: 'insane1',
    name: '発狂BMS難易度表',
    symbol: '★',
    total: 10,
    played: 6,
    lamps: [
        { clear: 'Hard', assist_grade: 0, count: 6 },
        { clear: 'NoPlay', assist_grade: 0, count: 4 },
    ],
    levels: [
        {
            level: '1',
            total: 10,
            played: 6,
            cleared: 6,
            hard_or_better: 6,
            lamps: [
                { clear: 'Hard', assist_grade: 0, count: 6 },
                { clear: 'NoPlay', assist_grade: 0, count: 4 },
            ],
        },
    ],
}

export const courses: DashboardCourses = {
    groups: [
        { id: 'stella', group: 'Stella', total: 10, played: 6, cleared: 4 },
        { id: 'satellite', group: 'Satellite', total: 8, played: 0, cleared: 0 },
    ],
    recent: [{ course_hash: 'c'.repeat(64), name: 'Stella st3', clear: 'Hard', ex_score: 2345, played_at: PLAYED_AT }],
}

export const createActivity = (title: string, changes: Partial<Activity> = {}): Activity => ({
    score_id: title,
    player: { id: 'bob' },
    player_name: 'Bob',
    clear: 'ExHard',
    assist_grade: 0,
    ex_score: 1500,
    minbp: 4,
    max_combo: 300,
    played_at: PLAYED_AT,
    scratch_auto: false,
    chart: { md5: MD5, sha256: SHA256, title, artist: 'artist', level: 12 },
    ...changes,
})

export const rivals: DashboardRivals = {
    rivals: [
        { login_id: 'bob', name: 'Bob' },
        { login_id: 'carol', name: 'Carol' },
    ],
    recent: [createActivity('Rival chart')],
    versus: [
        { login_id: 'bob', common: 10, wins: 6, losses: 3, draws: 1 },
        { login_id: 'carol', common: 0, wins: 0, losses: 0, draws: 0 },
    ],
    overtakes: [
        {
            player: { id: 'bob', name: 'Bob' },
            chart: { md5: MD5, sha256: SHA256, title: 'Taken chart', artist: 'artist' },
            ex_score: 1512,
            your_ex_score: 1500,
            scratch_auto: false,
            overtaken_at: PLAYED_AT,
        },
    ],
}

export const replays: DashboardReplays = {
    replays: [
        {
            id: 'replay-1',
            created_at: PLAYED_AT,
            chart: { md5: MD5, sha256: SHA256, title: 'Replay chart', level: 12 },
            clear: 'Hard',
            ex_score: 1800,
        },
        { id: 'replay-2', created_at: PLAYED_AT, chart: { md5: MD5, sha256: SHA256, title: '', level: null }, clear: null, ex_score: null },
    ],
}

export const profile: PlayerProfile = {
    id: LOGIN_ID,
    name: 'Alice',
    total_plays: 1234,
    rank_points: 0,
    extra: { dans: [{ system: 'stella', name: 'Stella', label: 'st3', assisted: false }] },
}

export const stats: PlayerStats = {
    total_plays: 1234,
    cleared: 300,
    lamps: [
        { clear: 'Hard', assist_grade: 0, count: 300 },
        { clear: 'Failed', assist_grade: 0, count: 100 },
    ],
    scratch_auto_charts: 7,
}

export const playDays: PlayerPlayDays = {
    days: Array.from({ length: PLAY_DAYS }, (_, index) => ({ date: getDate(index), plays: index, play_ms: index * MINUTE_MS })),
    total_plays: 435,
    total_ms: 435 * MINUTE_MS,
}

export const myDans: MyDans = {
    systems: [
        {
            system: 'stella',
            name: 'Stella',
            display: { mode: 'auto', label: null, assisted: false },
            shown: [{ system: 'stella', name: 'Stella', label: 'st3', assisted: false }],
            acquired: [
                {
                    label: 'st3',
                    assisted: false,
                    rank: 3,
                    course_hash: 'c'.repeat(64),
                    course_name: 'Stella st3',
                    course_gauge: 'LR2',
                    acquired_at: PLAYED_AT,
                },
            ],
        },
        { system: 'satellite', name: 'Satellite', display: { mode: 'auto', label: null, assisted: false }, shown: [], acquired: [] },
    ],
}

export const createFolder = (index: number): FolderSummary => ({
    id: `folder-${index}`,
    name: `Folder ${index}`,
    description: '',
    is_public: false,
    position: index,
    item_count: index * 10,
    updated_at: PLAYED_AT + index * DAY_MS,
})

const createWeakness = (key: string, trainingKinds: string[]): AiWeakness => ({
    key,
    kind: key.split(':')[0] ?? key,
    label_tags: [],
    value: -0.031,
    unit: 'ex_residual',
    evidence: 'strong',
    sample_level: 'high',
    notes: 1234,
    charts: 12,
    plays: 34,
    severity: 1,
    trend_delta: -0.012,
    selectable_for_folder: true,
    training_kinds: trainingKinds,
})

export const aiProfile: AiProfile = {
    profile_version: 1,
    window: { from: 0, to: 1, days: 90, plays: 40, charts: 20, notes: 40_000, stale: 0, auto_plays: 0, training_plays: 0 },
    density: {
        curve: [4, 8, 12, 16].map((from) => ({
            from_nps: from,
            to_nps: from === 16 ? null : from + 4,
            notes: 1000,
            charts: 5,
            ex_ratio: 0.95 - from / 100,
            ex_fit: 0.94 - from / 100,
            bp_rate: 0.01,
            bp_fit: 0.01,
        })),
        baseline_ex: 0.86,
        comfort_nps: 10,
        limit_nps_ex: 16,
        limit_nps_bp: 16,
        max_seen_nps: 18,
        peak_seen_2s: 20,
        ceiling_reached_ex: false,
        evidence: 'strong',
        sustained_minus_burst: { value: null, evidence: 'insufficient', sample_level: 'insufficient' },
    },
    cells: [],
    weaknesses: [
        createWeakness('tag:trill', ['trill']),
        createWeakness('lane:1', ['stream']),
        createWeakness('bp_context:stair', []),
        createWeakness('tag:jack', ['jack']),
    ],
    strengths: [],
    bp_runs: { longest_mean: null, histogram: {}, recovery_median: null },
    gauge: { drops_per_play: null, drop_mean_nps: null, overall_mean_nps: null },
    soflan: { events: 0, adjusted_share: null },
    notice: null,
}

export const createTrainingChart = (index: number, changes: Partial<AiTrainingChart> = {}): AiTrainingChart => ({
    id: `tc_${String(index).padStart(32, '0')}`,
    sha256: index === 1 ? TRAINED_SHA256 : String(index).repeat(64).slice(0, 64),
    title: `Training ${index}`,
    created_at: PLAYED_AT,
    focus_keys: ['tag:trill', 'lane:1'],
    kinds: ['trill'],
    note_count: 900,
    bpm: 150,
    play_level: 12,
    length_ms: 100_000,
    download_url: '/training',
    plays: 3,
    best_ex_ratio: 0.877,
    last_played_at: null,
    ...changes,
})

export const trainingCharts: AiTrainingChartList = {
    charts: [1, 2, 3, 4, 5, 6, 7].map((index) => createTrainingChart(index)),
    used: 7,
    limit: 20,
    can_create: true,
    needs_key: false,
}

const weekTotals: AiWeekly['totals'] = {
    plays: 21,
    charts: 9,
    active_days: 4,
    first_plays: 1,
    lamp_ups: 3,
    new_clears: 2,
    ex_ups: 5,
    fast: 10,
    slow: 8,
    fast_share: 0.55,
    mean_offset_ms: 1.5,
}

export const weekly: AiWeekly = {
    week: { start: '2026-11-02', end: '2026-11-08', in_progress: true },
    totals: weekTotals,
    previous: { ...weekTotals, plays: 15, active_days: 5, new_clears: 0 },
    lamp_changes: [],
    ex_changes: [],
    levels: [],
    notice: null,
    ai: null,
}

const createCandidate = (key: string, kind: AiRecommend['candidates'][number]['kind']): AiRecommend['candidates'][number] => ({
    key,
    md5: key.repeat(32),
    title: `Challenge ${key}`,
    artist: 'artist',
    level: '12',
    lamp: 'Failed',
    assist_grade: 0,
    ex_rate: 0.7,
    bp: 30,
    tags: [],
    kind,
    score: 1,
})

export const recommend: AiRecommend = {
    table: { id: 'insane1', name: '発狂BMS難易度表', symbol: '★' },
    frontier: null,
    levels: [],
    candidates: [createCandidate('a', 'failed'), createCandidate('b', 'unplayed'), createCandidate('c', 'lamp_up'), createCandidate('d', 'failed')],
    pattern_coverage: { with_features: 4, candidates: 4, stale_features: 0 },
    notice: null,
    ai: null,
}

export const createGoal = (index: number, achieved: number): AiGoal => ({
    id: `goal-${index}`,
    params: { kind: 'clear_all_level', table: 'insane1', level: '12' },
    created_at: PLAYED_AT,
    progress: { label: `Goal ${index}`, target: 50, achieved, done: achieved === 50, remaining: 50 - achieved, recent_updates: 2 },
})

export const goals: AiGoal[] = [50, 20, 0, 10, 30, 40, 5].map((achieved, index) => createGoal(index + 1, achieved))

export const judgeHabit: AiJudgeHabit = {
    plays: 40,
    from: null,
    to: null,
    fast_slow: { fast: 55, slow: 45, fast_share: 0.55, grade: 'strong', leaning: 'fast', by_grade: [] },
    offset: {
        plays: 40,
        notes: 9000,
        mean_offset_ms: -4.25,
        grade: 'strong',
        direction: 'later',
        suggested_shift_ms: 4,
        auto_adjust_plays: 0,
        source: 'trace',
    },
    trace_timing: { plays: 40, notes: 9000, mean_ms: null, ci_low_ms: null, ci_high_ms: null, grade: 'strong', lanes: [] },
    avgjudge: { plays: 0, older_ms: null, newer_ms: null, change_ms: null, grade: 'insufficient' },
    green: { plays: 0, latest: null, median: null, constant_plays: 0, buckets: [] },
    notice: null,
    ai: null,
}

export const gaugeAdvice: AiGaugeAdvice = {
    plays: { analyzed: 40, stale: 0, failed: 6, unknown_runs: 0 },
    gauges: [],
    rescues: [
        {
            key: 'a',
            level: '12',
            played: 'hard',
            failed: 4,
            rescued_by: [
                { gauge: 'easy', plays: 3 },
                { gauge: 'normal', plays: 2 },
            ],
        },
        { key: 'b', level: '11', played: 'hard', failed: 2, rescued_by: [{ gauge: 'easy', plays: 1 }] },
    ],
    options: [],
    score_rows: [],
    notice: null,
    ai: null,
}

export const credentials: AiCredential[] = [
    { provider: 'anthropic', key_hint: 'abcd', model: null, created_at: PLAYED_AT, last_validated_at: null, last_error_kind: null },
]

export const usage: AiUsageSummary = {
    day: '2026-11-04',
    month: '2026-11',
    today: { calls: 3, input_tokens: 100, output_tokens: 20, cached_input_tokens: 0 },
    this_month: { calls: 9, input_tokens: 1000, output_tokens: 500, cached_input_tokens: 0 },
    limits: { daily_calls: 30, concurrent_runs: 2, monthly_token_limit: null },
}

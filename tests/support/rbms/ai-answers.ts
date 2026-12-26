import type { AiGaugeAdvice } from '@entities/rbms/ai-gauge-advice/ai-gauge-advice.schema'
import type { AiGoal, AiGoalPlan } from '@entities/rbms/ai-goal/ai-goal.schema'
import type { AiJudgeHabit } from '@entities/rbms/ai-judge-habit/ai-judge-habit.schema'
import type { AiCoach, AiCompare } from '@entities/rbms/ai-play/ai-play.schema'
import type { AiProfile, AiProfileCell, AiWeakness } from '@entities/rbms/ai-profile/ai-profile.schema'
import type { AiPracticeFolder, AiRecommend } from '@entities/rbms/ai-recommend/ai-recommend.schema'
import type { AiRecordQueryAnswer, AiRecordQueryRow } from '@entities/rbms/ai-record-query/ai-record-query.schema'
import type { AiReport } from '@entities/rbms/ai-report/ai-report.schema'
import type {
    AiTrainingChart,
    AiTrainingChartDetail,
    AiTrainingChartList,
    AiTrainingPlay,
    AiTrainingRemoval,
} from '@entities/rbms/ai-training/ai-training.schema'
import type { AiWeekly } from '@entities/rbms/ai-weekly/ai-weekly.schema'
import type { AiCredential, AiInterpretationMeta, AiUsageSummary, AiUserSetting } from '@entities/rbms/ai/ai.schema'

export const SCORE_ID = 'sc_local_1'

const NOW = Date.UTC(2026, 9, 20, 3)
const DAY_MS = 86_400_000
const HEX_ID_LENGTH = 32
const SHA256_LENGTH = 64

const createMd5 = (letter: string) => letter.repeat(HEX_ID_LENGTH)
const createSha256 = (letter: string) => letter.repeat(SHA256_LENGTH)

/** An answer of the AI with how it was made. */
export const createAnswer = <Output>(output: Output, meta: Partial<AiInterpretationMeta> = {}) => ({
    output,
    cached: false,
    is_current: true,
    provider: 'anthropic' as const,
    model: 'claude-test',
    usage: { inputTokens: 900, outputTokens: 120, cachedInputTokens: 0 },
    created_at: NOW,
    ...meta,
})

export const createCredential = (overrides: Partial<AiCredential> = {}): AiCredential => ({
    provider: 'openai',
    key_hint: 'wxyz',
    model: 'gpt-test',
    created_at: NOW,
    last_validated_at: NOW,
    last_error_kind: null,
    ...overrides,
})

export const createUserSetting = (overrides: Partial<AiUserSetting> = {}): AiUserSetting => ({
    monthly_token_limit: null,
    default_provider: null,
    updated_at: null,
    ...overrides,
})

const TOKEN_TOTALS = { calls: 12, input_tokens: 9000, output_tokens: 1200, cached_input_tokens: 0 }

export const USAGE: AiUsageSummary = {
    day: '2026-10-20',
    month: '2026-10',
    today: TOKEN_TOTALS,
    this_month: TOKEN_TOTALS,
    limits: { daily_calls: 30, concurrent_runs: 1, monthly_token_limit: null },
}

export const createCell = (overrides: Partial<AiProfileCell> & Pick<AiProfileCell, 'key' | 'kind'>): AiProfileCell => ({
    value: -0.04,
    unit: 'ex_residual',
    ex_ratio: 0.8,
    bp_rate: 0.03,
    timing: null,
    notes: 900,
    charts: 12,
    plays: 20,
    auto_plays: 0,
    p_value: 0.01,
    q_threshold: 0.02,
    evidence: 'strong',
    leaning: 'weakness',
    sample_level: 'medium',
    trend_delta: null,
    interaction: null,
    ...overrides,
})

export const createWeakness = (overrides: Partial<AiWeakness> & Pick<AiWeakness, 'key' | 'kind'>): AiWeakness => ({
    label_tags: [],
    value: -0.06,
    unit: 'ex_residual',
    evidence: 'strong',
    sample_level: 'high',
    notes: 4200,
    charts: 25,
    plays: 60,
    severity: 0.06,
    trend_delta: 0.012,
    selectable_for_folder: true,
    training_kinds: ['trill'],
    ...overrides,
})

const createBin = (from: number, exRatio: number, bpRate: number) => ({
    from_nps: from,
    to_nps: from + 2,
    notes: 400 + from * 10,
    charts: 6,
    ex_ratio: exRatio,
    ex_fit: exRatio,
    bp_rate: bpRate,
    bp_fit: bpRate,
})

const createTiming = (meanMs: number, fastShare: number) => ({
    mean_ms: meanMs,
    sd_ms: 12,
    fast_mean_ms: 9,
    slow_mean_ms: -8,
    fast_share: fastShare,
})

export const createProfile = (overrides: Partial<AiProfile> = {}): AiProfile => ({
    profile_version: 1,
    window: { from: NOW - 90 * DAY_MS, to: NOW, days: 90, plays: 120, charts: 40, notes: 98_000, stale: 0, auto_plays: 3, training_plays: 7 },
    density: {
        curve: [createBin(4, 0.9, 0.01), createBin(8, 0.88, 0.02), createBin(12, 0.8, 0.05), createBin(16, 0.72, 0.1)],
        baseline_ex: 0.89,
        comfort_nps: 10,
        limit_nps_ex: 16,
        limit_nps_bp: 16,
        max_seen_nps: 16,
        peak_seen_2s: 21.5,
        ceiling_reached_ex: true,
        evidence: 'strong',
        sustained_minus_burst: { value: -0.03, evidence: 'uncertain', sample_level: 'low' },
    },
    cells: [
        createCell({ key: 'tag:trill', kind: 'tag', value: -0.06 }),
        createCell({ key: 'tag:chord_2', kind: 'tag', value: 0.03, leaning: 'strength' }),
        createCell({ key: 'combo:trill+stair', kind: 'combo', value: -0.08, interaction: -0.03 }),
        createCell({ key: 'combo:jack+dense', kind: 'combo', value: -0.03, evidence: 'uncertain', leaning: null }),
        createCell({ key: 'combo:chord_2+dense', kind: 'combo', value: 0.02, evidence: 'insufficient', leaning: null }),
        createCell({ key: 'hand:right', kind: 'hand', value: 0.01, timing: createTiming(-0.6, 0.4) }),
        createCell({ key: 'hand:left', kind: 'hand', value: -0.02, timing: createTiming(1.4, 0.6) }),
        createCell({ key: 'lane:S', kind: 'lane', value: -0.05 }),
        createCell({ key: 'lane:1', kind: 'lane', value: 0.02, evidence: 'insufficient' }),
        createCell({ key: 'timing:jack', kind: 'timing', value: -3.2, unit: 'ms', timing: createTiming(-1.8, 0.35) }),
        createCell({ key: 'timing:ln_release_then_hit', kind: 'timing', value: 4.1, unit: 'ms', timing: createTiming(5.2, 0.7) }),
        createCell({ key: 'bp_context:stair', kind: 'bp_context', value: 2.4, unit: 'ratio', notes: 80 }),
        createCell({ key: 'gauge_context:dense', kind: 'gauge_context', value: 1.8, unit: 'ratio', notes: 60, evidence: 'uncertain', leaning: null }),
        createCell({ key: 'fatigue', kind: 'fatigue', value: -0.02 }),
    ],
    weaknesses: [
        createWeakness({ key: 'tag:trill', kind: 'tag', label_tags: ['trill'] }),
        createWeakness({ key: 'lane:S', kind: 'lane', selectable_for_folder: false, training_kinds: [] }),
        createWeakness({ key: 'lane:1', kind: 'lane', value: -0.04, trend_delta: null, training_kinds: ['stream'] }),
        createWeakness({ key: 'density:limit', kind: 'density', value: 16, unit: 'nps', training_kinds: ['stream'] }),
    ],
    strengths: [createWeakness({ key: 'tag:chord_2', kind: 'tag', value: 0.03, trend_delta: null })],
    bp_runs: { longest_mean: 6.5, histogram: { '1': 40, '2-3': 12 }, recovery_median: 18 },
    gauge: { drops_per_play: 1.2, drop_mean_nps: 15.4, overall_mean_nps: 9.8 },
    soflan: { events: 30, adjusted_share: 0.5 },
    notice: null,
    ...overrides,
})

const createLevel = (level: string, clearRate: number) => ({
    key: `level.${level}`,
    level,
    charts: 40,
    played: 30,
    cleared: Math.round(40 * clearRate),
    hard_or_better: 3,
    clear_rate: clearRate,
})

const createCandidate = (letter: string, title: string) => ({
    key: `chart.${createMd5(letter)}`,
    md5: createMd5(letter),
    title,
    artist: 'Artist',
    level: '12',
    lamp: 'Failed' as const,
    assist_grade: 0 as const,
    ex_rate: 82.5,
    bp: 40,
    tags: [{ tag: 'trill', ratio: 0.3 }],
})

export const CANDIDATES = [createCandidate('a', 'Alpha'), createCandidate('b', 'Bravo')]

export const createRecommend = (overrides: Partial<AiRecommend> = {}): AiRecommend => ({
    table: { id: 'insane1', name: '発狂', symbol: '★' },
    frontier: createLevel('12', 0.3),
    levels: [createLevel('11', 0.75), createLevel('12', 0.3), createLevel('13', 0.1)],
    candidates: CANDIDATES.map((candidate) => ({ ...candidate, kind: 'failed', score: 3.8, focus_keys: ['tag:trill'] })),
    pattern_coverage: { with_features: 2, candidates: 2, stale_features: 0 },
    profile_keys: ['tag:trill'],
    notice: null,
    ai: null,
    ...overrides,
})

export const RECOMMEND_OUTPUT = {
    summary: '★12 에 들어섰습니다.',
    picks: [{ md5: createMd5('b'), reason: '트릴이 많은 곡부터', focus_key: `chart.${createMd5('b')}` }],
}

export const createPracticeFolder = (overrides: Partial<AiPracticeFolder> = {}): AiPracticeFolder => ({
    source: 'recommend',
    table_id: 'insane1',
    tag: null,
    goal_id: null,
    focus_key: null,
    candidates: CANDIDATES,
    folders: { used: 1, limit: 50, can_create: true },
    notice: null,
    ai: null,
    ...overrides,
})

export const PRACTICE_OUTPUT = {
    name_suffix: '트릴',
    description: '트릴을 천천히 익힙니다.',
    items: [{ md5: createMd5('b'), memo: '먼저 치세요' }],
}

export const GOALS: AiGoal[] = [
    {
        id: 'goal_1',
        params: { kind: 'lamp_count_at_level', table: 'insane1', level: '12', lamp: 'Hard', count: 5 },
        created_at: NOW,
        progress: { label: '★12 에서 Hard 이상 5곡', target: 5, achieved: 3, done: false, remaining: 2, recent_updates: 4 },
    },
    {
        id: 'goal_2',
        params: { kind: 'density_limit', table: 'insane1', target_nps: 18, baseline: 14 },
        created_at: NOW,
        progress: {
            label: '밀도 한계 18 NPS 이상',
            target: 18,
            achieved: 16,
            done: false,
            remaining: 1,
            recent_updates: 2,
            current: 16,
            ratio: 0.5,
        },
    },
]

export const createGoalPlan = (overrides: Partial<AiGoalPlan> = {}): AiGoalPlan => ({
    goal: GOALS[0],
    remaining: CANDIDATES,
    notice: null,
    ai: createAnswer({
        summary: '두 주면 됩니다.',
        steps: [
            { week_index: 1, focus: '트릴 익히기', chart_md5s: [createMd5('a')], check_key: 'level.12' },
            { week_index: 2, focus: '쉬기', chart_md5s: [], check_key: 'level.12' },
        ],
    }),
    ...overrides,
})

const createTotals = (plays: number, fastShare: number | null): AiWeekly['totals'] => ({
    plays,
    charts: plays,
    active_days: 4,
    first_plays: 2,
    lamp_ups: 3,
    new_clears: 1,
    ex_ups: 5,
    fast: 700,
    slow: 300,
    fast_share: fastShare,
    mean_offset_ms: 1.2,
})

const LAMP_CHANGE = {
    key: 'chart.a',
    title: 'Alpha',
    level: '★12',
    from_lamp: 'Failed',
    from_assist_grade: 0,
    to_lamp: 'Hard',
    to_assist_grade: 0,
    from_ex_rate: 80,
    to_ex_rate: 86,
    scratch_auto: false,
} as const

export const createWeekly = (overrides: Partial<AiWeekly> = {}): AiWeekly => ({
    week: { start: '2026-10-19', end: '2026-10-25', in_progress: true },
    totals: createTotals(30, 0.7),
    previous: createTotals(12, null),
    lamp_changes: [LAMP_CHANGE, { ...LAMP_CHANGE, key: 'chart.b', title: '', to_lamp: 'LightAssistEasy', to_assist_grade: 3, scratch_auto: true }],
    ex_changes: [],
    levels: [],
    training: { created: 1, plays: 6, charts: 2 },
    focus: [{ key: 'tag:trill', kind: 'tag', unit: 'ex_residual', profile_value: -0.06, value: -0.04, previous: null, plays: 8, previous_plays: 0 }],
    notice: null,
    ai: null,
    ...overrides,
})

const INSIGHT = { key: 'tag.trill', title: '트릴', body: '트릴에서 EX 를 가장 많이 잃습니다.', tone: 'weakness' } as const

export const WEEKLY_OUTPUT = { headline: '램프가 세 개 올랐습니다.', highlights: [INSIGHT], next_week: '트릴을 이어서 치세요.' }

export const createReport = (overrides: Partial<AiReport> = {}): AiReport => ({
    plays: { analyzed: 22, measured: 20, stale: 1, failed: 1, from: NOW - DAY_MS, to: NOW },
    tags: [
        {
            key: 'tag.trill',
            tag: 'trill',
            notes: 400,
            plays: 20,
            auto_plays: 0,
            ex_ratio: 0.7,
            residual: -0.12,
            grade: 'strong',
            leaning: 'weakness',
        },
        { key: 'tag.jack', tag: 'jack', notes: 40, plays: 2, auto_plays: 0, ex_ratio: 0.9, residual: 0.04, grade: 'insufficient', leaning: null },
    ],
    lanes: ['1', '2', '3', '4', '5', '6', '7', 'S'].map((name) => ({ key: `lane.${name}`, name, notes: 200, ex_ratio: 0.8, fast_share: 0.6 })),
    density: [{ key: 'density.8', name: '8~10', notes: 400, ex_ratio: 0.85 }],
    fatigue: { key: 'fatigue', plays: 20, mean_delta: -0.05 },
    timing: { key: 'timing.bias', notes: 3000, mean_ms: 1.2 },
    options: [{ key: 'option.Off', option: 'Off', plays: 20, share: 1 }],
    preferred: [{ key: 'preferred.stream', tag: 'stream', repeat_share: 0.4, all_share: 0.3, diff: 0.1 }],
    lamps: null,
    score_rows: { plays: 50, fast: 12_000, slow: 9000 },
    profile_keys: ['tag:trill'],
    notice: null,
    ai: null,
    ...overrides,
})

export const REPORT_OUTPUT = {
    headline: '트릴이 약하고 연타가 강합니다.',
    strengths: [{ ...INSIGHT, key: 'tag.jack', title: '연타', body: '연타가 안정적입니다.', tone: 'strength' as const }],
    weaknesses: [INSIGHT],
    habits: [{ ...INSIGHT, key: 'timing.bias', title: '빠른 판정', body: '조금 빠르게 칩니다.', tone: 'neutral' as const }],
    practice_focus: [{ key: 'tag.trill', action: '트릴 곡을 하루 세 판' }],
    caveats: ['표본이 20판입니다.'],
}

export const createJudgeHabit = (overrides: Partial<AiJudgeHabit> = {}): AiJudgeHabit => ({
    plays: 12,
    from: NOW - DAY_MS,
    to: NOW,
    fast_slow: {
        fast: 840,
        slow: 360,
        fast_share: 0.7,
        grade: 'strong',
        leaning: 'fast',
        by_grade: [
            { grade: 'great', early: 500, late: 200 },
            { grade: 'good', early: 40, late: 30 },
            { grade: 'bad', early: 5, late: 9 },
        ],
    },
    offset: {
        plays: 12,
        notes: 10_800,
        mean_offset_ms: 4.4,
        grade: 'strong',
        direction: 'later',
        suggested_shift_ms: -4,
        auto_adjust_plays: 0,
        source: 'trace',
    },
    trace_timing: {
        plays: 9,
        notes: 9000,
        mean_ms: 4.1,
        ci_low_ms: 3.8,
        ci_high_ms: 4.4,
        grade: 'strong',
        lanes: [{ key: 'lane.S', lane: 'S', notes: 400, mean_ms: 7.1, deviation_ms: 3 }],
    },
    avgjudge: { plays: 12, older_ms: 14, newer_ms: 10, change_ms: -4, grade: 'uncertain' },
    green: {
        plays: 12,
        latest: { green: 300, lane_ms: 500, is_estimated: true },
        median: { green: 301, lane_ms: 502, is_estimated: false },
        constant_plays: 0,
        buckets: [
            { key: 'green.300', from: { green: 300, lane_ms: 500 }, to: { green: 310, lane_ms: 517 }, plays: 12, fast_share: 0.7, ex_rate: 0.85 },
        ],
    },
    tag_timing: [{ key: 'timing:jack', tag: 'jack', notes: 900, deviation_ms: -3.2, mean_ms: 0.9, sd_ms: 14, fast_share: 0.35 }],
    hand_timing: [{ key: 'hand:left', hand: 'left', notes: 4000, mean_ms: 5, sd_ms: 11, fast_share: 0.7 }],
    notice: null,
    ai: null,
    ...overrides,
})

export const JUDGE_HABIT_OUTPUT = {
    summary: '조금 빠르게 칩니다.',
    offset_direction: 'later' as const,
    offset_reasoning: '평균이 4.4 ms 빠릅니다.',
    green_direction: 'keep' as const,
    green_reasoning: '판마다 고르게 나옵니다.',
    notes: [INSIGHT],
}

export const createGaugeAdvice = (overrides: Partial<AiGaugeAdvice> = {}): AiGaugeAdvice => ({
    plays: { analyzed: 20, stale: 0, failed: 0, unknown_runs: 2 },
    gauges: [{ key: 'gauge.hard', gauge: 'hard', plays: 14, cleared: 6 }],
    rescues: [{ key: 'rescue.12', level: '★12', played: 'hard', failed: 8, rescued_by: [{ gauge: 'normal', plays: 5 }] }],
    options: [
        { key: 'option.random', option: 'random', plays: 12, ex_ratio: 0.84, tags: [{ tag: 'jack', residual: -0.03, grade: 'strong', notes: 300 }] },
    ],
    score_rows: [{ gauge: 'hard', plays: 40, cleared: 18 }],
    drop_contexts: { drop_mean_nps: 15.4, overall_mean_nps: 9.8, tags: [{ key: 'gauge_context:dense', lift: 1.8, notes: 60, evidence: 'strong' }] },
    notice: null,
    ai: null,
    ...overrides,
})

export const GAUGE_ADVICE_OUTPUT = {
    summary: '노멀로 먼저 깨세요.',
    gauge_advice: [{ gauge: 'normal' as const, reasoning: '실패한 8판 가운데 5판이 노멀이면 통과입니다.' }],
    option_advice: [{ option: 'random' as const, reasoning: '연타가 풀립니다.' }],
}

const createSegment = (index: number, bp: number) => ({
    key: `seg.s${String(index).padStart(2, '0')}`,
    id: `s${String(index).padStart(2, '0')}`,
    from_ms: index * 4000,
    to_ms: (index + 1) * 4000,
    chart_notes: 40,
    notes: 40,
    ex_ratio: 0.75,
    bp,
    combo_breaks: bp,
    fast: 12,
    slow: 8,
    top_tags: [{ tag: 'trill', notes: 12 }],
    gauge: Math.max(0, 80 - index * 2),
    peak_nps: 12.5,
})

export const COACH_ANALYSIS: NonNullable<AiCoach['analysis']> = {
    run_end: 'finished',
    overall: { notes: 1280, ex_ratio: 0.64 },
    segments: Array.from({ length: 32 }, (_, index) => createSegment(index, index % 5)),
    problem_segments: ['s04', 's09'],
    drops: [{ key: 'drop.1', from_ms: 16_000, to_ms: 18_000, drop: 22 }],
    gauge: {
        selected: 'normal',
        interval_ms: 500,
        curves: [
            { gauge: 'normal', end: 82, cleared: true, outcome: 'cleared' },
            { gauge: 'hard', end: 0, cleared: null, outcome: 'unknown' },
        ],
    },
    pattern_join: 'absent',
    bp_runs: [{ from_ms: 17_000, to_ms: 17_900, length: 6, start_nps: 14, recovery_notes: null, preceding_tags: [{ tag: 'trill', notes: 5 }] }],
    profile_keys: ['tag:trill'],
    drop_contexts: [{ from_ms: 16_000, to_ms: 18_000, chart_notes: 30, bp: 9, mean_nps: 14.2, top_tags: [{ tag: 'dense', notes: 20 }] }],
}

export const createCoach = (overrides: Partial<AiCoach> = {}): AiCoach => ({
    play: {
        score_id: SCORE_ID,
        played_at: NOW,
        chart: { sha256: createSha256('a'), md5: createMd5('a'), title: '<b>Chart</b>', artist: 'Artist' },
        lamp: 'Normal',
        assist_grade: 0,
        ex_score: 1641,
        max_ex_score: 2560,
        minbp: 63,
        random: 'Off',
        gauge: 'Normal',
        scratch_auto: false,
    },
    analysis: COACH_ANALYSIS,
    notice: null,
    ai: null,
    ...overrides,
})

export const COACH_OUTPUT = {
    summary: '다섯째 구간에서 무너졌습니다.',
    segments: [{ segment_id: 's04', diagnosis: '트릴이 늦습니다.', advice: '손목을 푸세요.' }],
    next_try: '천천히.',
}

const COMPARE_SIDE = {
    who: 'me',
    login_id: 'local_user',
    score_id: SCORE_ID,
    played_at: NOW,
    lamp: 'Normal',
    ex_score: 1641,
    random: 'Off',
    scratch_auto: false,
} as const

const createCompareSegment = (index: number, exDiff: number | null) => ({
    key: `seg.s0${index}`,
    id: `s0${index}`,
    from_ms: index * 4000,
    to_ms: (index + 1) * 4000,
    chart_notes: 40,
    ex_diff: exDiff,
    bp_diff: exDiff === null ? null : 1,
    cumulative_ex_diff: exDiff,
    top_tags: [{ tag: 'trill', notes: 12 }],
    peak_nps: 12.5,
    mean_err_ms: 1.4,
})

export const createCompare = (overrides: Partial<AiCompare> = {}): AiCompare => ({
    against: 'best',
    base: COMPARE_SIDE,
    target: { ...COMPARE_SIDE, score_id: 'sc_best', lamp: 'Hard', ex_score: 1650 },
    mode: 'segments',
    reason: null,
    segments: [createCompareSegment(0, -2), createCompareSegment(1, null), createCompareSegment(2, null)],
    gap_segments: ['s00'],
    totals: null,
    rivals: [
        { login_id: 'rival', name: 'Rival', allows_segments: true },
        { login_id: 'quiet', name: 'Quiet', allows_segments: false },
    ],
    notice: null,
    ai: null,
    ...overrides,
})

const JUDGE_TOTALS = { lamp: 'LightAssistEasy', ex_score: 1641, minbp: 63, pgreat: 700, great: 241, good: 90, bad: 13, poor: 50 } as const

export const COMPARE_TOTALS: NonNullable<AiCompare['totals']> = {
    base: { ...JUDGE_TOTALS, assist_grade: 4 },
    target: { ...JUDGE_TOTALS, assist_grade: 0, ex_score: 1650 },
}

export const createTrainingId = (index: number) => `tc_${index.toString(16).padStart(HEX_ID_LENGTH, '0')}`

export const createTrainingChart = (index: number, overrides: Partial<AiTrainingChart> = {}): AiTrainingChart => ({
    id: createTrainingId(index),
    sha256: index.toString(16).padStart(SHA256_LENGTH, '0'),
    title: `R-BMS Training · 2026-10-0${index} · PUSH`,
    created_at: NOW - index * DAY_MS,
    focus_keys: ['tag:trill'],
    kinds: ['trill'],
    note_count: 600,
    bpm: 160,
    play_level: 12,
    length_ms: 55_000,
    download_url: `https://bms.example/api/training/${createTrainingId(index)}/chart.zip`,
    plays: 0,
    best_ex_ratio: null,
    last_played_at: null,
    ...overrides,
})

export const createTrainingList = (overrides: Partial<AiTrainingChartList> = {}): AiTrainingChartList => {
    const { charts } = {
        charts: [createTrainingChart(1, { plays: 3, best_ex_ratio: 0.877 }), createTrainingChart(2, { focus_keys: ['tag:jack', 'lane:1'] })],
        ...overrides,
    }
    return { used: charts.length, limit: 20, can_create: charts.length < 20, needs_key: false, ...overrides, charts }
}

const createTrainingSection = (
    index: number,
    { focusKey, kind, laneHint }: { focusKey: string; kind: AiTrainingChartDetail['sections'][number]['kind']; laneHint: 'all' | 'left' },
) => ({
    index,
    focus_key: focusKey,
    kind,
    from_ms: index * 12_000,
    to_ms: (index + 1) * 12_000,
    target_nps: 8 + index,
    actual_nps: 8.4 + index,
    actual_rps: index === 0 ? null : 6.2 + index,
    lane_hint: laneHint,
    intent: `intent ${index}`,
})

const createSectionResult = (index: number, exRatio: number) => ({ index, ex_ratio: exRatio, bp: 2, mean_err_ms: 1.5, fast: 3, slow: 4 })

export const createTrainingPlay = (scoreId: string, overrides: Partial<AiTrainingPlay> = {}): AiTrainingPlay => ({
    score_id: scoreId,
    played_at: NOW,
    clear: 6,
    ex_score: 1080,
    ex_ratio: 0.9,
    bp: 12,
    random: 'Off',
    sections: null,
    ...overrides,
})

export const createTrainingDetail = (overrides: Partial<AiTrainingChartDetail> = {}): AiTrainingChartDetail => ({
    ...createTrainingChart(1, { best_ex_ratio: 0.93 }),
    focus_keys: ['tag:trill', 'lane:1'],
    play_count: 4,
    description: 'Trill and left lane work',
    advice: 'Keep the wrists loose',
    sections: [
        createTrainingSection(0, { focusKey: 'warmup', kind: 'stream', laneHint: 'all' }),
        createTrainingSection(1, { focusKey: 'tag:trill', kind: 'trill', laneHint: 'all' }),
        createTrainingSection(2, { focusKey: 'lane:1', kind: 'stream', laneHint: 'left' }),
        createTrainingSection(3, { focusKey: 'cooldown', kind: 'rest', laneHint: 'all' }),
    ],
    corrections: [
        { section: 1, field: 'kind', from: 'jack', to: 'trill' },
        { section: 4, field: 'focus_key', from: 'tag:unknown', to: null },
        { section: null, field: 'base_bpm', from: 151, to: 152 },
    ],
    plays: [
        createTrainingPlay('score-newest', {
            random: 'Mirror',
            ex_ratio: 0.93,
            sections: [createSectionResult(1, 0.9), createSectionResult(2, 0.6)],
        }),
        createTrainingPlay('score-middle', { ex_ratio: 0.88, sections: [createSectionResult(1, 0.86), createSectionResult(2, 0.8)] }),
        createTrainingPlay('score-oldest', { ex_ratio: 0.82, sections: [createSectionResult(1, 0.8), createSectionResult(2, 0.75)] }),
        createTrainingPlay('score-no-trace', { ex_ratio: null }),
    ],
    before_after: [
        {
            focus_key: 'tag:trill',
            unit: 'ex_residual',
            before: { value: -0.08, unit: 'ex_residual', notes: 900, charts: 12, evidence: 'strong' },
            after: { value: -0.04, unit: 'ex_residual', notes: 400, charts: 3, evidence: 'uncertain', plays: 6 },
            delta: 0.04,
        },
        {
            focus_key: 'lane:1',
            unit: 'ex_residual',
            before: { value: -0.05, unit: 'ex_residual', notes: 700, charts: 9, evidence: 'strong' },
            after: null,
            delta: null,
        },
    ],
    ...overrides,
})

export const TRAINING_REMOVAL: AiTrainingRemoval = {
    removes: { training_chart: 1, folder_items: 2 },
    keeps: { chart_pattern: 1, scores: 3, traces: 2, replays: 1 },
}

export const createRecordRow = (overrides: Partial<AiRecordQueryRow> = {}): AiRecordQueryRow => ({
    score_id: 'score-1',
    chart_sha256: createSha256('f'),
    chart_md5: createMd5('a'),
    title: 'Alpha',
    artist: 'Artist A',
    table_level: '★12',
    lamp: 'Hard',
    assist_grade: 0,
    ex_score: 1800,
    ex_rate: 90,
    bp: 5,
    played_at: NOW,
    random: 'Random',
    gauge: 'Hard',
    scratch_auto: false,
    ...overrides,
})

export const UNPLAYED_ROW = createRecordRow({
    score_id: null,
    chart_sha256: null,
    chart_md5: createMd5('b'),
    title: 'Unplayed',
    lamp: 'NoPlay',
    ex_score: null,
    ex_rate: null,
    bp: null,
    played_at: null,
    random: null,
    gauge: null,
    scratch_auto: null,
})

export const createRecordAnswer = (overrides: Partial<AiRecordQueryAnswer> = {}): AiRecordQueryAnswer => ({
    plan: {
        filters: [{ field: 'lamp', op: 'gte', value: 'Hard' }],
        sort_field: 'played_at',
        sort_dir: 'desc',
        limit: 20,
        explanation: '하드 이상인 판을 최근 순으로 보입니다.',
    },
    issues: [],
    result: { source: 'scores', rows: [createRecordRow()] },
    ai: {
        cached: false,
        provider: 'anthropic',
        model: 'claude-test',
        usage: { inputTokens: 300, outputTokens: 50, cachedInputTokens: 0 },
        created_at: NOW,
    },
    ...overrides,
})

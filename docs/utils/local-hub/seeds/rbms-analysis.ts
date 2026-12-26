import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { z } from 'zod'
import { createInsert, type SqlValue } from './sql-insert'

const GOLDEN_DIRECTORY = 'tools/compare/golden/rbms'
const TRAINING_DIRECTORY = 'src/rbms/synthesis/contract'
const HOUR_MS = 3_600_000
/** Keeps every play within the 90 days of a weakness profile, and some of them in this week. */
const PLAY_INTERVAL_MS = 11 * HOUR_MS
const PLAY_ANALYSIS_VERSION = 3
const OLD_ANALYSIS_VERSION = 2
const PATTERN_ANALYSIS_VERSION = 2
const TRAINING_GENERATOR_VERSION = 3
/** The first runs of the golden file have everything that can be measured. */
const MEASURED_RUNS = 14
const PLAY_COUNT = 66
/** These two runs have the same notes, judged differently. */
const COMPARED_RUNS = { mine: 14, other: 19 }
/** A run that has the results of the parts of a training chart. */
const TRAINING_RUN = 42
const TRAINING_PLAY_COUNT = 4
const RANDOM_OPTIONS = ['Off', 'Mirror', 'Random', 'RRandom', 'SRandom']
const SELECTED_GAUGES = [0, 1, 3, 5]
/** What the gauges of some plays came to, so that the advice about them has something to go by. */
const GAUGE_OUTCOMES = ['failed', 'failed', 'cleared', 'unknown', 'cleared', 'failed', 'cleared', 'failed', 'failed']
const GAUGE = { NORMAL: 2 }
const CLEAR = { NORMAL: 5, HARD: 6 }
const PATTERN_FORMAT = { version: 1, parserVersion: 5 }

export const ANALYZED_CHART_COUNT = MEASURED_RUNS + 1

const runSchema = z.object({
    input: z.object({
        trace: z.looseObject({
            mode: z.string(),
            chart: z.object({ md5: z.string(), sha256: z.string() }),
            notes: z.looseObject({ state: z.array(z.number()), err_us: z.array(z.number()) }),
        }),
    }),
    output: z.looseObject({
        scratch_auto: z.boolean(),
        gauge: z.looseObject({ curves: z.array(z.looseObject({})) }),
        pattern: z.looseObject({}),
    }),
})
const runsSchema = z.object({ cases: z.array(runSchema) })
const featuresSchema = z.object({ cases: z.array(z.object({ output: z.object({ features: z.looseObject({}) }) })) })
const specSchema = z.object({ spec: z.looseObject({}) })

type Run = z.infer<typeof runSchema>
type AnalyzedChart = { md5: string; sha256: string }
type AnalyzedPlay = {
    id: string
    accountId: string
    run: Run
    chart: AnalyzedChart
    playedAt: number
    random: string
    isJoined: boolean
    selectedGauge?: number
    state?: 'old' | 'failed'
}
type AnalysisOptions = {
    hubDirectory: string
    hubSource: string
    userId: string
    adminId: string
    /** Three rivals of the user. The first may be compared part by part, the second keeps its parts to itself and the third has another rival. */
    rivalIds: [string, string, string]
    patternCharts: AnalyzedChart[]
    today: number
}

const readJson = async <Schema extends z.ZodType>(schema: Schema, ...path: string[]) => schema.parse(await Bun.file(resolve(...path)).json())

const readRuns = async (hubDirectory: string) => (await readJson(runsSchema, hubDirectory, GOLDEN_DIRECTORY, 'analysis-trace-summary.json')).cases

const getRun = (runs: Run[], number: number) => {
    const run = runs[number]
    if (run === undefined) throw new Error(`hub 의 분석 자료에 ${number} 번 판이 없다`)
    return run
}

/** How many notes each analyzed chart has. The charts of a table that the plays go to need the same numbers. */
export const readAnalyzedNoteCounts = async (hubDirectory: string) => {
    const runs = await readRuns(hubDirectory)
    return Array.from(
        { length: ANALYZED_CHART_COUNT },
        (_, index) => getRun(runs, index === MEASURED_RUNS ? COMPARED_RUNS.mine : index).input.trace.notes.state.length,
    )
}

const countJudgments = ({ input }: Run) => {
    const { state, err_us: errors } = input.trace.notes
    const count = (judgment: number, isEarly?: boolean) =>
        state.filter((value, index) => value === judgment && (isEarly === undefined || (errors[index] ?? 0) > 0 === isEarly)).length
    const [pgreat, great, good, bad, poor] = [count(1), count(2), count(3), count(4), count(5)]
    const [egr, egd, ebd] = [count(2, true), count(3, true), count(4, true)]
    return { notes: state.length, pgreat, great, good, bad, poor, egr, egd, ebd, exScore: pgreat * 2 + great, minBp: bad + poor }
}

const createScoreRow = (play: AnalyzedPlay): Record<string, SqlValue> => {
    const { notes, pgreat, great, good, bad, poor, egr, egd, ebd, exScore, minBp } = countJudgments(play.run)
    return {
        id: play.id,
        account_id: play.accountId,
        chart_sha256: play.chart.sha256,
        chart_md5: play.chart.md5,
        mode: play.run.input.trace.mode,
        clear: minBp > notes / 10 ? CLEAR.NORMAL : CLEAR.HARD,
        ...{ pgreat, great, good, bad, poor, egr, egd, ebd },
        ...{ epg: Math.floor(pgreat / 2), lpg: Math.ceil(pgreat / 2), lgr: great - egr, lgd: good - egd, lbd: bad - ebd },
        ...{ fast: egr + egd + ebd, slow: great + good + bad - egr - egd - ebd },
        avgjudge: 9000 + ((exScore * 7) % 6000),
        ex_score: exScore,
        max_ex_score: notes * 2,
        max_combo: Math.floor(notes / 2),
        notes,
        passnotes: notes,
        minbp: minBp,
        gauge_value: 62,
        gauge: GAUGE.NORMAL,
        random: play.random,
        scratch_auto: play.run.output.scratch_auto ? 1 : 0,
        green_number: 280 + (exScore % 60),
        client: 'local-hub',
        verified: 1,
        played_at: play.playedAt,
        extra: JSON.stringify({ mean_offset_us: 1500 + (exScore % 3000), rule_version: 4 }),
    }
}

const createTraceRow = ({ id, accountId, run, chart, playedAt }: AnalyzedPlay): Record<string, SqlValue> => {
    const text = JSON.stringify({ ...run.input.trace, score_id: id, chart })
    const data = gzipSync(text)
    return {
        id: `tr_${id}`.slice(0, 36),
        score_id: id,
        account_id: accountId,
        chart_sha256: chart.sha256,
        chart_md5: chart.md5,
        played_at: playedAt,
        format_version: 1,
        note_count: run.input.trace.notes.state.length,
        byte_size: text.length,
        stored_size: data.length,
        data,
        created_at: playedAt,
    }
}

const createAnalysisRow = ({ id, run, chart, isJoined, selectedGauge, state, playedAt }: AnalyzedPlay): Record<string, SqlValue> => {
    const { gauge, pattern } = run.output
    const version = state === 'old' ? OLD_ANALYSIS_VERSION : PLAY_ANALYSIS_VERSION
    const summary = {
        ...run.output,
        analysis_version: version,
        ...(isJoined ? { pattern: { ...pattern, join: 'matched', md5: chart.md5 } } : {}),
        ...(selectedGauge === undefined
            ? {}
            : {
                  gauge: {
                      ...gauge,
                      selected: selectedGauge,
                      curves: GAUGE_OUTCOMES.map((outcome, index) => ({ ...(gauge.curves[index] ?? gauge.curves[0]), outcome })),
                  },
              }),
    }
    const failed = { analysis_version: version, pattern_analysis_version: PATTERN_ANALYSIS_VERSION, failed: true }
    return {
        trace_id: `tr_${id}`.slice(0, 36),
        analysis_version: version,
        summary: JSON.stringify(state === 'failed' ? failed : summary),
        pattern_join: state === 'failed' ? 'failed' : isJoined ? 'matched' : 'absent',
        computed_at: playedAt,
    }
}

const createBestRows = (plays: AnalyzedPlay[]): Record<string, SqlValue>[] => {
    const groups = Map.groupBy(plays, ({ accountId, chart, run }) => `${accountId}:${chart.md5}:${run.output.scratch_auto}`)
    return [...groups.values()].map((group) => {
        const best = group.reduce((left, right) => (countJudgments(right.run).exScore > countJudgments(left.run).exScore ? right : left))
        const { clear, ex_score, minbp, max_combo, scratch_auto } = createScoreRow(best)
        return {
            chart_sha256: best.chart.sha256,
            account_id: best.accountId,
            score_id: best.id,
            ...{
                clear: clear ?? null,
                ex_score: ex_score ?? null,
                minbp: minbp ?? null,
                max_combo: max_combo ?? null,
                scratch_auto: scratch_auto ?? null,
            },
        }
    })
}

const createTrainingTarget = (value: number, unit = 'ex_residual') => ({ value, unit, notes: 900, charts: 12, evidence: 'strong' })

/** Two training charts that the hub could have made: one of the user with plays on it, and one of somebody else. */
const createTrainingCharts = async ({ hubSource, userId, adminId, today }: AnalysisOptions) => {
    const directory = resolve(hubSource, TRAINING_DIRECTORY)
    const [{ spec }, bms] = await Promise.all([
        readJson(specSchema, directory, 'basic-160.spec.json'),
        Bun.file(resolve(directory, 'basic-160.bms')).text(),
    ])
    return [
        { id: `tc_${'a'.repeat(32)}`, accountId: userId },
        { id: `tc_${'b'.repeat(32)}`, accountId: adminId },
    ].map(({ id, accountId }): Record<string, SqlValue> => {
        const content = `${bms}\n*${id}\n`
        return {
            id,
            account_id: accountId,
            md5: new Bun.CryptoHasher('md5').update(content).digest('hex'),
            sha256: new Bun.CryptoHasher('sha256').update(content).digest('hex'),
            title: 'R-BMS Training · 2026-11-04 · PUSH',
            play_level: 9,
            bpm: 160,
            note_count: 382,
            length_ms: 58_125,
            generator_version: TRAINING_GENERATOR_VERSION,
            spec: JSON.stringify(spec),
            request: JSON.stringify({
                focus_key: 'auto',
                intensity: 'push',
                advice: '앞의 세 구간에서 손의 힘을 빼고 박자만 맞춘다.',
                description: '트릴과 밀도 한계를 함께 연습하는 곡이다.',
                plan: { description: '', base_bpm: 160, shape: 'flat', level: 0.5, sections: [], advice: '' },
            }),
            profile_snapshot: JSON.stringify({
                profile_version: 1,
                fingerprint: 'f'.repeat(64),
                computed_at: today,
                targets: {
                    'density:limit': createTrainingTarget(10, 'nps'),
                    'tag:trill': createTrainingTarget(0.05),
                    'tag:scratch_run': createTrainingTarget(-0.4),
                },
            }),
            bms: new TextEncoder().encode(content),
            provider: 'anthropic',
            model: 'mock-answer',
            created_at: today - 30 * 24 * HOUR_MS,
        }
    })
}

const createPlays = (runs: Run[], charts: AnalyzedChart[], training: AnalyzedChart, { userId, rivalIds, today }: AnalysisOptions) => {
    const measured = Array.from({ length: PLAY_COUNT }, (_, index): AnalyzedPlay[] => {
        const chart = charts[index % MEASURED_RUNS]
        if (chart === undefined) return []
        return [
            {
                id: `sc_local_trace_${index + 1}`,
                accountId: userId,
                run: getRun(runs, index % MEASURED_RUNS),
                chart,
                playedAt: today - HOUR_MS - index * PLAY_INTERVAL_MS,
                random: RANDOM_OPTIONS[Math.floor(index / 3) % RANDOM_OPTIONS.length] ?? 'Off',
                isJoined: index % 4 !== 3,
                ...(index % 5 === 1 ? { selectedGauge: SELECTED_GAUGES[Math.floor(index / 5) % SELECTED_GAUGES.length] } : {}),
                ...(index === 20 ? { state: 'failed' as const } : {}),
                ...(index === 21 ? { state: 'old' as const } : {}),
            },
        ]
    }).flat()
    const comparedChart = charts[MEASURED_RUNS]
    if (comparedChart === undefined) return measured

    const compared = [
        { id: 'sc_local_compare', accountId: userId, run: COMPARED_RUNS.mine },
        { id: 'sc_local_compare_best', accountId: userId, run: COMPARED_RUNS.other },
        ...rivalIds.map((accountId, index) => ({ id: `sc_local_rival_${index + 1}`, accountId, run: COMPARED_RUNS.other })),
    ].map(({ id, accountId, run }, index): AnalyzedPlay => ({
        ...{ id, accountId, run: getRun(runs, run), chart: comparedChart, playedAt: today - (index + 2) * 24 * HOUR_MS, random: 'Off' },
        isJoined: false,
    }))
    const trained = Array.from({ length: TRAINING_PLAY_COUNT }, (_, index): AnalyzedPlay => ({
        id: `sc_local_training_${index + 1}`,
        accountId: userId,
        run: getRun(runs, TRAINING_RUN),
        chart: training,
        playedAt: today - (index + 1) * 26 * HOUR_MS,
        random: index === 0 ? 'Mirror' : 'Off',
        isJoined: false,
    }))
    return [...measured, ...compared, ...trained]
}

const createPatterns = async ({ hubDirectory, patternCharts, today }: AnalysisOptions) => {
    const { cases } = await readJson(featuresSchema, hubDirectory, GOLDEN_DIRECTORY, 'analysis-chart-features.json')
    return patternCharts.map(({ md5, sha256 }, index) => ({
        md5,
        sha256,
        mode: 'BEAT_7K',
        format_version: PATTERN_FORMAT.version,
        parser_version: PATTERN_FORMAT.parserVersion,
        content_hash: sha256,
        data: gzipSync('{}'),
        features: JSON.stringify(cases[index % cases.length]?.output.features ?? null),
        features_version: PATTERN_ANALYSIS_VERSION,
        updated_at: today,
    }))
}

/**
 * Writes plays that were recorded note by note with their analysis, for one player. The others keep results alone.
 * The recordings and what the analysis made of them come from the golden files of the hub.
 * @param charts - `ANALYZED_CHART_COUNT` charts with the note counts of `readAnalyzedNoteCounts` that the user has not played otherwise
 */
export const createAnalysisData = async (charts: AnalyzedChart[], options: AnalysisOptions) => {
    const { hubDirectory, userId, rivalIds, today } = options
    const [runs, trainingCharts, patterns] = await Promise.all([readRuns(hubDirectory), createTrainingCharts(options), createPatterns(options)])
    const [training] = trainingCharts
    const plays = createPlays(runs, charts, { md5: String(training?.md5), sha256: String(training?.sha256) }, options)
    const [sharingRival, silentRival] = rivalIds
    return [
        createInsert('rbms_score', plays.map(createScoreRow)),
        createInsert('rbms_chart_best', createBestRows(plays)),
        createInsert('rbms_play_trace', plays.map(createTraceRow)),
        createInsert('rbms_play_analysis', plays.map(createAnalysisRow)),
        createInsert('rbms_chart_pattern', patterns),
        createInsert('rbms_training_chart', trainingCharts),
        createInsert(
            'rbms_chart',
            trainingCharts.slice(0, 1).map(({ sha256 = null, md5 = null, title = null, note_count = null }) => ({
                ...{ sha256, md5, title, notes: note_count },
                ...{ artist: 'R-BMS', genre: 'R-BMS TRAINING', mode: 'BEAT_7K' },
            })),
        ),
        createInsert(
            'rbms_rival',
            [sharingRival, silentRival].map((rivalId) => ({ account_id: rivalId, rival_account_id: userId })),
        ),
        createInsert(
            'rbms_play_share_setting',
            [sharingRival, silentRival].map((rivalId, index) => ({ account_id: rivalId, rival_segments: index === 0 ? 1 : 0, updated_at: today })),
        ),
    ]
}

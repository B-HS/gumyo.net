import { scryptSync } from 'node:crypto'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { z } from 'zod'
import { ACCOUNTS, getSessionToken, PASSWORD } from '../accounts'
import { toSqlText } from '../database'
import { SEED_USER_ID } from './hub'
import { ANALYZED_CHART_COUNT, createAnalysisData, readAnalyzedNoteCounts } from './rbms-analysis'
import { createInsert } from './sql-insert'

const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000
const TABLE_PATH = 'assets/rbms/tables/insane1/data.json'
const MODE = 'BEAT_7K'
const PASSWORD_SALT = '6c6f63616c2d6875622d6f6e6c792d31'
const PASSWORD_COST = { N: 2 ** 14, r: 16, p: 1, maxmem: 2 ** 26 }
const PASSWORD_KEY_BYTES = 64

const PLAYER_COUNT = 28
const CHART_COUNT = 120
const SNAPSHOT_CHART_COUNT = 60
/** The level that the user is told to try next. Its charts have patterns, so that the AI screens show tags. */
const FIRST_LEVEL = '1'
/** The first chart that nobody has a result on. The plays with a recording go to the charts from here. */
const ANALYZED_CHART_START = 80
const REGISTERED_FOLDER_SIZES = [40, 60, 20]
const LAMP = { FAILED: 1, LIGHT_ASSIST: 3, FULL_COMBO: 8, PERFECT: 9, MAX: 10 }
const LAMP_COUNT = 11
const GRADE_COUNT = 5
const GAUGE = { NORMAL: 2, HARD: 3, CLASS: 6 }
const REPLAY_COUNT = 3
const REPLAY_EVENT_COUNT = 400
const LANE_COUNT = 8
const BUILD_SHA256 = 'b'.repeat(64)
const LONG_TITLE = '제목이 아주 길어서 한 줄에 들어가지 않는 곡의 이름을 확인하는 시험용 차트 [ANOTHER 7KEYS LONG VERSION]'

const ADMIN_ID = 'local-rbms-admin'
const USER_ID = 'local-rbms-user'
const getPlayerId = (number: number) => `local-rbms-player-${number}`
const PASSWORD_PLAYER_ID = getPlayerId(1)

const tableEntrySchema = z.object({ md5: z.string(), title: z.string(), artist: z.string(), level: z.string() })
type TableEntry = z.infer<typeof tableEntrySchema>
type Chart = TableEntry & { sha256: string; notes: number }
type Play = {
    id: string
    accountId: string
    chart: Chart
    clear: number
    grade: number
    gauge: number
    exScore: number
    minBp: number
    combo: number
    isScratchAuto: boolean
    playedAt: number
    replayId: string | null
}

const sha256 = (value: string) => new Bun.CryptoHasher('sha256').update(value).digest('hex')
const md5 = (value: string) => new Bun.CryptoHasher('md5').update(value).digest('hex')
const createNumbers = (count: number) => Array.from({ length: count }, (_, index) => index)

/** The same number between 0 and 1 for the same words, so that every start has the same data. */
const pick = (...words: (string | number)[]) => Number.parseInt(sha256(words.join(':')).slice(0, 8), 16) / 2 ** 32

const hashPassword = () => `${PASSWORD_SALT}:${scryptSync(PASSWORD, PASSWORD_SALT, PASSWORD_KEY_BYTES, PASSWORD_COST).toString('hex')}`

const createAccounts = (ownerId: string) => {
    const password = hashPassword()
    const linked = [
        { id: ADMIN_ID, user_id: ownerId, ...ACCOUNTS.admin },
        { id: USER_ID, user_id: SEED_USER_ID, ...ACCOUNTS.user },
    ].map(({ username, ...account }) => ({ ...account, login_id: username, password, linked_at: '2026-01-02' }))
    const players = createNumbers(PLAYER_COUNT).map((index) => ({
        id: getPlayerId(index + 1),
        user_id: null,
        name: index === 0 ? '이름이 아주 길어서 표의 칸에 다 들어가지 않는 시험용 플레이어' : `플레이어 ${index + 1}`,
        email: `player${index + 1}@example.test`,
        login_id: `player_${index + 1}`,
        password,
        linked_at: null,
    }))
    return [
        createInsert('rbms_account', [...linked, ...players]),
        `INSERT INTO site_session (token_hash, site, user_id, hub_session_id, expires_at)
            SELECT SHA2(token, 256), 'rbms', user_id, id, expires_at FROM session WHERE token IN (${(['admin', 'user', 'editor'] as const)
                .map((role) => toSqlText(getSessionToken(role)))
                .join(', ')});`,
        `INSERT INTO site_session (token_hash, site, account_id, expires_at)
            VALUES (SHA2(${toSqlText(getSessionToken('operator'))}, 256), 'rbms', ${toSqlText(PASSWORD_PLAYER_ID)}, '2036-01-01');`,
        createInsert('rbms_api_token', [
            {
                id: 'local-rbms-token',
                account_id: USER_ID,
                token_hash: sha256('local-hub-only-game-token'),
                label: '거실 컴퓨터',
                created_at: '2026-01-03',
            },
        ]),
        createInsert(
            'rbms_rival',
            [1, 2, 3].map((number) => ({ account_id: USER_ID, rival_account_id: getPlayerId(number) })),
        ),
    ]
}

const nameChart = (entry: TableEntry, index: number): TableEntry => {
    if (index === 1) return { ...entry, title: LONG_TITLE }
    return index === 2 ? { ...entry, title: '', artist: '' } : entry
}

const createCharts = (entries: TableEntry[], analyzedNoteCounts: number[]): Chart[] =>
    entries.map(nameChart).map((entry, index) => ({
        ...entry,
        sha256: sha256(entry.md5),
        notes: analyzedNoteCounts[index - ANALYZED_CHART_START] ?? 900 + Math.floor(pick('notes', entry.md5) * 1600),
    }))

const createPlay = (accountId: string, chart: Chart, chartIndex: number, attempt: number, today: number): Play => {
    const words = [accountId, chart.md5, attempt]
    const skill = 0.55 + pick('skill', accountId) * 0.3
    const isScratchAuto = pick('scratch', ...words) < 0.2
    const clear = isScratchAuto ? LAMP.LIGHT_ASSIST : (chartIndex + Math.floor(pick('lamp', ...words) * LAMP_COUNT)) % LAMP_COUNT || LAMP.FAILED
    const gauge = isScratchAuto ? Math.floor(pick('gauge', ...words) * GRADE_COUNT) : GAUGE.NORMAL
    const isFullCombo = clear >= LAMP.FULL_COMBO
    const rate = clear === LAMP.MAX ? 1 : Math.min(0.98, skill + pick('rate', ...words) * 0.2)
    const minBp = isFullCombo ? 0 : 1 + Math.floor(pick('bp', ...words) * 120)
    const isOwn = accountId === USER_ID
    return {
        id: `sc_${md5(words.join(':')).slice(0, 30)}`,
        accountId,
        chart,
        clear,
        grade: clear === LAMP.LIGHT_ASSIST ? gauge : 0,
        gauge,
        exScore: Math.floor(chart.notes * 2 * rate),
        minBp,
        combo: isFullCombo ? chart.notes : Math.floor(chart.notes * (0.2 + pick('combo', ...words) * 0.6)),
        isScratchAuto,
        playedAt: today - Math.floor(pick('day', ...words) * 80) * DAY_MS - Math.floor(pick('hour', ...words) * 9 * HOUR_MS),
        replayId: isOwn && attempt === 0 && chartIndex < REPLAY_COUNT ? `rp_local_${chartIndex + 1}` : null,
    }
}

const createPlays = (charts: Chart[], today: number) => {
    const accounts = [
        { id: USER_ID, chartCount: 80, attempts: 3 },
        { id: ADMIN_ID, chartCount: 24, attempts: 1 },
        ...createNumbers(PLAYER_COUNT).map((index) => ({ id: getPlayerId(index + 1), chartCount: 30 - index, attempts: 1 })),
    ]
    return accounts.flatMap(({ id, chartCount, attempts }) =>
        charts
            .slice(0, chartCount)
            .flatMap((chart, chartIndex) => createNumbers(attempts).map((attempt) => createPlay(id, chart, chartIndex, attempt, today))),
    )
}

const compareStanding = (left: Play, right: Play) =>
    left.clear - right.clear || left.grade - right.grade || left.exScore - right.exScore || right.minBp - left.minBp

const createScores = (charts: Chart[], plays: Play[]) => {
    const standings = Map.groupBy(plays, ({ accountId, chart, isScratchAuto }) => `${accountId}:${chart.md5}:${isScratchAuto}`)
    const bests = [...standings.values()].map((group) => group.reduce((best, play) => (compareStanding(play, best) > 0 ? play : best)))
    return [
        createInsert(
            'rbms_chart',
            charts.map((chart, index) => ({
                sha256: chart.sha256,
                md5: chart.md5,
                title: chart.title,
                artist: chart.artist,
                genre: 'LOCAL TEST',
                level: 12,
                total: 300,
                mode: MODE,
                judge: 75,
                minbpm: 150,
                maxbpm: index % 3 === 0 ? 300 : 150,
                notes: chart.notes,
                has_ln: index % 4 === 0 ? 1 : 0,
            })),
        ),
        createInsert(
            'rbms_score',
            plays.map(({ id, accountId, chart, clear, gauge, exScore, minBp, combo, isScratchAuto, playedAt, replayId }) => {
                const pgreat = Math.max(0, exScore - chart.notes)
                const great = exScore - pgreat * 2
                const missed = Math.max(0, chart.notes - pgreat - great)
                return {
                    id,
                    account_id: accountId,
                    chart_sha256: chart.sha256,
                    chart_md5: chart.md5,
                    mode: MODE,
                    clear,
                    epg: Math.floor(pgreat / 2),
                    lpg: Math.ceil(pgreat / 2),
                    egr: Math.floor(great * 0.6),
                    lgr: great - Math.floor(great * 0.6),
                    egd: missed,
                    pgreat,
                    great,
                    good: missed,
                    fast: Math.floor(great * 0.6),
                    slow: great - Math.floor(great * 0.6),
                    ex_score: exScore,
                    max_ex_score: chart.notes * 2,
                    max_combo: combo,
                    notes: chart.notes,
                    passnotes: chart.notes,
                    minbp: minBp,
                    gauge_value: 80,
                    gauge,
                    scratch_auto: isScratchAuto ? 1 : 0,
                    client: 'local-hub',
                    client_build_sha256: BUILD_SHA256,
                    client_platform: 'macos',
                    verified: 1,
                    replay_id: replayId,
                    played_at: playedAt,
                }
            }),
        ),
        createInsert(
            'rbms_chart_best',
            bests.map(({ id, accountId, chart, clear, grade, exScore, minBp, combo, isScratchAuto }) => ({
                chart_sha256: chart.sha256,
                account_id: accountId,
                score_id: id,
                clear,
                assist_grade: grade,
                ex_score: exScore,
                minbp: minBp,
                max_combo: combo,
                scratch_auto: isScratchAuto ? 1 : 0,
            })),
        ),
        createInsert(
            'rbms_replay',
            plays.flatMap(({ id, accountId, chart, replayId, isScratchAuto }) => {
                if (replayId === null) return []
                const events = createNumbers(REPLAY_EVENT_COUNT).map((index) => ({
                    t_us: Math.floor(index / 2) * 150_000 + (index % 2) * 60_000,
                    lane: Math.floor(index / 2) % LANE_COUNT,
                    press: index % 2 === 0,
                }))
                const data = JSON.stringify(events)
                return {
                    id: replayId,
                    account_id: accountId,
                    chart_sha256: chart.sha256,
                    score_id: id,
                    format: 'rbms-replay',
                    mode: MODE,
                    gauge: GAUGE.HARD,
                    scratch_auto: isScratchAuto ? 1 : 0,
                    client_build_sha256: BUILD_SHA256,
                    event_count: events.length,
                    duration_us: events.at(-1)?.t_us ?? 0,
                    size: data.length,
                    data,
                }
            }),
        ),
        createInsert('rbms_client_build', [
            {
                sha256: BUILD_SHA256,
                version: '1.0.0',
                platform: 'macos',
                channel: 'stable',
                released_at: 1_767_225_600_000,
                trusted: 1,
                note: '시험용',
            },
            { sha256: 'c'.repeat(64), version: '0.9.0', platform: 'windows', channel: 'beta', released_at: 1_764_547_200_000, trusted: 0, note: '' },
        ]),
    ]
}

/** Stage results of the dans that the hub bundles. `hub rbms-courses` has to run before. */
const createCourseData = (today: number) => {
    const createResult = (accountId: string, rank: number, exScore: number, clear: number) => {
        const id = `cs_local_${accountId}_${rank}`.slice(0, 36)
        const from = `FROM rbms_dan_course WHERE \`system\` = 'genoside2018_sp' AND \`rank\` = ${rank}`
        const best = `course_hash, '${accountId}', '${id}', ${clear}, ${exScore}, 30, 700`
        return [
            `INSERT INTO rbms_course_score (course_hash, account_id, id, clear, ex_score, minbp, max_combo, max_ex_score, gauge_value, gauge, played_at)
                SELECT ${best}, 8000, 62, ${GAUGE.CLASS}, ${today - rank * DAY_MS} ${from};`,
            `INSERT INTO rbms_course_best (course_hash, account_id, course_score_id, clear, ex_score, minbp, max_combo) SELECT ${best} ${from};`,
        ]
    }
    const createDan = (accountId: string, rank: number, isAssisted: boolean) =>
        `INSERT INTO rbms_user_dan (account_id, \`system\`, label, \`rank\`, course_hash, course_score_id, course_gauge, gauge, acquired_at, assisted)
            SELECT '${accountId}', \`system\`, label, \`rank\`, course_hash, 'cs_local', 'LR2', ${GAUGE.CLASS}, ${today - rank * DAY_MS}, ${isAssisted ? 1 : 0}
            FROM rbms_dan_course WHERE \`system\` = 'genoside2018_sp' AND \`rank\` = ${rank};`
    return [
        ...[USER_ID, ...createNumbers(12).map((index) => getPlayerId(index + 1))].flatMap((accountId, index) =>
            createResult(accountId, 1, 7600 - index * 130, 5),
        ),
        ...createResult(USER_ID, 2, 7100, 4),
        createDan(USER_ID, 1, false),
        createDan(USER_ID, 2, false),
        createDan(USER_ID, 3, true),
        createDan(PASSWORD_PLAYER_ID, 1, false),
        createDan(getPlayerId(2), 2, true),
    ]
}

const createSnapshots = (charts: Chart[], today: number) =>
    [
        { id: 'stella-sl', name: 'Satellite', symbol: 'sl', page: 'sl' },
        { id: 'stella-st', name: 'Stella', symbol: 'st', page: 'st' },
    ].flatMap(({ id, name, symbol, page }) => {
        const header = JSON.stringify({ name, symbol, data_url: 'score.json' })
        const known = charts.slice(0, SNAPSHOT_CHART_COUNT / 2)
        const entries = createNumbers(SNAPSHOT_CHART_COUNT).map((index) => ({
            md5: known[index]?.md5 ?? md5(`${id}:${index}`),
            level: index % 13,
            title: known[index]?.title ?? `${name} 시험 곡 ${index + 1}`,
            artist: '시험 작곡가',
            url: 'https://example.test/song',
            url_diff: 'https://example.test/chart',
        }))
        const data = JSON.stringify(entries)
        return `INSERT INTO rbms_table_snapshot
            (table_id, header_url, data_url, header_sha256, data_sha256, header_gz, data_gz, entry_count, level_count, fetched_at, checked_at, last_outcome)
            VALUES ('${id}', 'https://stellabms.xyz/${page}/header.json', 'https://stellabms.xyz/${page}/score.json', '${sha256(header)}', '${sha256(data)}',
                0x${gzipSync(header).toString('hex')}, 0x${gzipSync(data).toString('hex')}, ${entries.length}, 13, ${today}, ${today}, 'saved');`
    })

const createTables = (charts: Chart[], today: number) => [
    ...createSnapshots(charts, today),
    createInsert('rbms_difficulty_table', [{ id: 'local-table', name: '서버에 등록한 표', url: 'https://example.test/table', extra: '{}' }]),
    createInsert(
        'rbms_table_folder',
        REGISTERED_FOLDER_SIZES.map((_, index) => ({
            id: `local-table#${index}`,
            table_id: 'local-table',
            name: `LEVEL ${index + 1}`,
            position: index,
        })),
    ),
    createInsert(
        'rbms_table_chart',
        REGISTERED_FOLDER_SIZES.flatMap((size, index) =>
            charts.slice(0, size).map((chart) => ({ folder_id: `local-table#${index}`, chart_sha256: chart.sha256 })),
        ),
    ),
    `INSERT INTO rbms_table_course (table_id, course_hash)
        SELECT 'local-table', course_hash FROM rbms_dan_course WHERE \`system\` = 'genoside2018_sp' AND \`rank\` <= 2;`,
    createInsert(
        'rbms_chart_blocklist',
        createNumbers(4).map((index) => ({
            sha256: sha256(`blocked:${index}`),
            md5: md5(`blocked:${index}`),
            source_id: 'iidx-9-style',
            source_label: '9th style',
            path: `local/막은 곡 ${index + 1} [SPA].bme`,
        })),
    ),
]

const createFolders = (charts: Chart[]) => {
    const folders = [
        { id: 'uf_000000000000000000000000000001', account_id: USER_ID, name: '연습할 곡', description: '매일 한 번씩 칩니다.', size: 12 },
        { id: 'uf_000000000000000000000000000002', account_id: USER_ID, name: '좋아하는 곡', description: '', size: 3 },
        { id: 'uf_000000000000000000000000000003', account_id: USER_ID, name: '빈 폴더', description: '', size: 0 },
        { id: 'uf_000000000000000000000000000004', account_id: ADMIN_ID, name: '관리자의 폴더', description: '', size: 5 },
    ]
    return [
        createInsert(
            'rbms_user_folder',
            folders.map(({ size, ...folder }, position) => ({ ...folder, position, item_count: size, updated_at: 1_767_225_600_000 })),
        ),
        createInsert(
            'rbms_user_folder_item',
            folders.flatMap(({ id, size }) =>
                charts.slice(0, size).map((chart, position) => ({
                    folder_id: id,
                    md5: chart.md5,
                    sha256: chart.sha256,
                    title: chart.title,
                    artist: chart.artist,
                    note: position === 0 ? '끝부분의 계단이 어렵다' : '',
                    position,
                })),
            ),
        ),
    ]
}

const createAiData = (charts: Chart[], today: number) => [
    createInsert(
        'rbms_ai_usage',
        createNumbers(20).map((index) => ({
            account_id: USER_ID,
            day: new Date(today - index * DAY_MS).toISOString().slice(0, 10),
            calls: 3 + (index % 5),
            input_tokens: 12_000 + index * 500,
            output_tokens: 3_000 + index * 100,
            cached_input_tokens: 4_000,
        })),
    ),
    createInsert('rbms_ai_user_setting', [{ account_id: USER_ID, monthly_token_limit: 500_000, updated_at: 1_767_225_600_000 }]),
    createInsert(
        'rbms_ai_goal',
        [
            { id: 'aig_000000000000000000000000000001', params: { kind: 'clear_all_level', table: 'insane1', level: charts[0]?.level ?? '1' } },
            {
                id: 'aig_000000000000000000000000000002',
                params: { kind: 'ex_rate_on_chart', table: 'insane1', md5: charts[0]?.md5 ?? '', ex_rate: 90 },
            },
        ].map(({ id, params }) => ({ id, account_id: USER_ID, kind: params.kind, params: JSON.stringify(params), created_at: today - DAY_MS })),
    ),
    createInsert('rbms_setting_blob', [
        { account_id: USER_ID, name: 'config', format: 'json', content: '{"hispeed":3.5}', size: 15, updated_at: 1_767_225_600_000 },
    ]),
]

/**
 * Writes the players, plays, tables and folders of the rbms app. The charts are the first ones of the table that the hub bundles, so the pages of that table show lamps.
 * Run it after `hub rbms-courses`. Every account has the password of `accounts.ts`.
 */
export const createRbmsData = async ({ hubDirectory, hubSource, ownerId }: { hubDirectory: string; hubSource: string; ownerId: string }) => {
    const entries = z.array(tableEntrySchema).parse(await Bun.file(resolve(hubSource, TABLE_PATH)).json())
    const charts = createCharts(entries.slice(0, CHART_COUNT), await readAnalyzedNoteCounts(hubDirectory))
    const today = Math.floor(Date.now() / HOUR_MS) * HOUR_MS
    return [
        ...createAccounts(ownerId),
        ...createScores(charts, createPlays(charts, today)),
        ...createCourseData(today),
        ...createTables(charts, today),
        ...createFolders(charts),
        ...createAiData(charts, today),
        ...(await createAnalysisData(charts.slice(ANALYZED_CHART_START, ANALYZED_CHART_START + ANALYZED_CHART_COUNT), {
            ...{ hubDirectory, hubSource, userId: USER_ID, adminId: ADMIN_ID, today },
            rivalIds: [getPlayerId(1), getPlayerId(2), getPlayerId(3)],
            patternCharts: [
                ...charts,
                ...entries
                    .slice(CHART_COUNT)
                    .filter(({ level }) => level === FIRST_LEVEL)
                    .map(({ md5: chartMd5 }) => ({ md5: chartMd5, sha256: sha256(chartMd5) })),
            ],
        })),
    ].join('\n')
}

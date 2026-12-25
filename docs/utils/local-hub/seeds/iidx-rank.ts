import { Database } from 'bun:sqlite'
import { resolve } from 'node:path'
import { hashPassword } from 'better-auth/crypto'
import { ACCOUNTS, getSessionToken, PASSWORD } from '../accounts'

type Chart = {
    id: string
    title: string
    difficulty: string
    version: string
    normalRank: string | null
    hardRank: string | null
    normalPersonal: boolean
    hardPersonal: boolean
}
type Catalog = { charts: Chart[]; source: { updatedAt: string | null; fetchedAt: string | null; url: string } }
type Parser = { parseCatalogSources: (normal: string, hard: string, intro: string) => Catalog }

const FIXTURE_DIRECTORY = 'src/entities/catalog/__tests__/fixtures'
const LAMPS = ['EASY', 'CLEAR', 'HARD', 'EX_HARD', 'FULL_COMBO', 'ASSIST', 'FAILED']
const GRADES = ['A', 'AA', 'AAA', 'B', null]
const RECORDS = { admin: { every: 5, offset: 1 }, user: { every: 2, offset: 0 } }
const NOTICE_COUNT = 2
const POST_COUNT = 27
const COMMENT_COUNT = 34
const AUTHOR_COUNT = 3
const IMPORTED_EVERY = 3
const IMPORT_ID = 1
const IMPORT = {
    channel: 'extension',
    game_version: 34,
    style: 0,
    dj_name: 'LOCAL',
    iidx_id: '1234-5678',
    dan_rank: '中伝',
    dj_point: 5123.4,
    play_count_sp: 1234,
    play_count_dp: 3,
    radar_notes: 120.5,
    radar_chord: 98.1,
    radar_peak: 110,
    radar_charge: 70,
    radar_scratch: 85,
    radar_soflan: 60,
}
const MS_PER_HOUR = 60 * 60 * 1000
const SESSION_EXPIRES_AT = Date.parse('2036-01-01T00:00:00Z')
const AVATAR = { key: 'avatar/00000000-0000-4000-8000-0000000000a1.png', size: 1000 }

const [databasePath = ''] = Bun.argv.slice(2)
const now = Date.now()

const createId = (group: number, index: number) => `00000000-0000-4000-8${String(group).padStart(3, '0')}-${String(index).padStart(12, '0')}`
const hoursAgo = (hours: number) => new Date(now - hours * MS_PER_HOUR).toISOString()

const USERS = [
    { id: createId(1, 1), role: 'admin', handle: ACCOUNTS.admin.username, bio: '운영자 계정이다', ...ACCOUNTS.admin, sessionRole: 'admin' },
    { id: createId(1, 2), role: 'user', handle: ACCOUNTS.user.username, bio: '서열표를 채우는 중', ...ACCOUNTS.user, sessionRole: 'user' },
    {
        id: createId(1, 3),
        role: 'user',
        handle: 'local_other',
        bio: '',
        name: '다른 사용자',
        email: 'other@example.test',
        username: 'local_other',
        sessionRole: null,
    },
    {
        id: createId(1, 4),
        role: 'user',
        handle: 'local_blocked',
        bio: '',
        name: '차단된 사용자',
        email: 'blocked@example.test',
        username: 'local_blocked',
        sessionRole: null,
    },
] as const
const [admin, member, other, blocked] = USERS

const text = (value: string) => ({ type: 'text', text: value })
const paragraph = (value: string) => ({ type: 'paragraph', content: [text(value)] })
const createDocument = (title: string) =>
    JSON.stringify({
        type: 'doc',
        content: [
            { type: 'heading', attrs: { level: 2 }, content: [text(title)] },
            paragraph('본문 첫 문단이다. 줄바꿈과 여백을 비교하려고 두 줄이 넘는 길이로 적었다. 좁은 화면에서는 세 줄이 된다.'),
            { type: 'bulletList', content: ['하나', '둘', '셋'].map((item) => ({ type: 'listItem', content: [paragraph(item)] })) },
            { type: 'blockquote', content: [paragraph('인용한 문장')] },
        ],
    })

const { parseCatalogSources }: Parser = await import(resolve(process.cwd(), 'src/entities/catalog/catalog.parser.ts'))
const [normal = '', hard = '', intro = ''] = await Promise.all(
    ['normal', 'hard', 'intro'].map((name) => Bun.file(resolve(FIXTURE_DIRECTORY, `catalog-${name}.html`)).text()),
)
const { charts, source } = parseCatalogSources(normal, hard, intro)
const password = await hashPassword(PASSWORD)

const database = new Database(databasePath)

const insert = (table: string, rows: Record<string, string | number | boolean | null>[]) => {
    const columns = Object.keys(rows[0] ?? {})
    const statement = database.prepare(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
    rows.forEach((row) => statement.run(...Object.values(row)))
}

const createRecords = (userId: string, { every, offset }: { every: number; offset: number }) =>
    charts
        .filter((_, index) => index % every === offset)
        .map(({ id }, index) => {
            const isImported = userId === member.id && index % IMPORTED_EVERY === 0
            return {
                user_id: userId,
                chart_id: id,
                lamp: LAMPS[index % LAMPS.length] ?? 'CLEAR',
                score_grade: GRADES[index % GRADES.length] ?? null,
                ex_score: isImported ? 1800 + index : null,
                miss_count: isImported ? index % 40 : null,
                source: isImported ? 'eamusement' : 'manual',
                memo: index % 9 === 0 ? '비교용 메모' : '',
                updated_at: hoursAgo(index),
            }
        })

const records = [...createRecords(admin.id, RECORDS.admin), ...createRecords(member.id, RECORDS.user)]
const importedCount = records.filter(({ source }) => source === 'eamusement').length

const getAuthor = (index: number) => {
    if (index < NOTICE_COUNT) return admin
    if (index === NOTICE_COUNT) return member
    if (index === NOTICE_COUNT + POST_COUNT) return blocked
    return USERS[index % AUTHOR_COUNT] ?? member
}
const posts = Array.from({ length: NOTICE_COUNT + POST_COUNT + 1 }, (_, index) => {
    const isNotice = index < NOTICE_COUNT
    const title = isNotice ? `공지 ${index + 1}` : `일반 글 ${index - NOTICE_COUNT + 1}. 제목이 긴 글은 목록에서 어떻게 줄어드는지 본다`
    return {
        id: createId(2, index + 1),
        author_id: getAuthor(index).id,
        kind: isNotice ? 'notice' : 'general',
        title,
        content: createDocument(title),
        comment_count: index === NOTICE_COUNT ? COMMENT_COUNT : 0,
        created_at: hoursAgo(index * 7 + 1),
        updated_at: hoursAgo(index * 7 + 1),
    }
})

database.transaction(() => {
    insert(
        'user',
        USERS.map(({ id, name, email, role }) => ({ id, name, email, email_verified: 1, role, created_at: now, updated_at: now })),
    )
    insert(
        'account',
        USERS.map(({ id }, index) => ({
            id: createId(3, index + 1),
            account_id: id,
            provider_id: 'credential',
            user_id: id,
            password,
            created_at: now,
            updated_at: now,
        })),
    )
    insert(
        'session',
        USERS.flatMap(({ id, sessionRole }, index) =>
            sessionRole === null
                ? []
                : [
                      {
                          id: createId(4, index + 1),
                          expires_at: SESSION_EXPIRES_AT,
                          token: getSessionToken(sessionRole),
                          created_at: now,
                          updated_at: now,
                          user_id: id,
                      },
                  ],
        ),
    )
    insert(
        'user_profile',
        USERS.map(({ id, handle, bio }) => ({
            user_id: id,
            handle,
            bio,
            avatar_key: id === member.id ? AVATAR.key : null,
            is_public: 1,
            created_at: hoursAgo(48),
            updated_at: hoursAgo(48),
        })),
    )
    insert('uploaded_file', [
        { key: AVATAR.key, owner_id: member.id, purpose: 'avatar', content_type: 'image/png', size: AVATAR.size, created_at: hoursAgo(48) },
    ])
    insert('user_follow', [
        { follower_id: member.id, followee_id: admin.id, created_at: hoursAgo(20) },
        { follower_id: other.id, followee_id: member.id, created_at: hoursAgo(10) },
    ])
    insert('user_block', [{ blocker_id: member.id, blocked_id: blocked.id, created_at: hoursAgo(5) }])
    insert(
        'catalog_charts',
        charts.map((chart) => ({
            id: chart.id,
            title: chart.title,
            difficulty: chart.difficulty,
            version: chart.version,
            normal_rank: chart.normalRank,
            hard_rank: chart.hardRank,
            normal_personal: chart.normalPersonal,
            hard_personal: chart.hardPersonal,
            is_active: 1,
        })),
    )
    insert('catalog_source', [
        {
            id: 'primary',
            updated_at: source.updatedAt,
            fetched_at: source.fetchedAt,
            chart_count: charts.length,
            url: source.url,
            revision: 1,
            last_attempt_at: source.fetchedAt,
        },
    ])
    insert('eamusement_import', [
        {
            ...IMPORT,
            id: IMPORT_ID,
            user_id: member.id,
            generated_at: hoursAgo(1),
            received_count: importedCount * 2,
            matched_count: importedCount,
            changed_count: importedCount,
            created_at: hoursAgo(1),
        },
    ])
    insert('user_record', records)
    insert(
        'user_record_history',
        records.map(({ updated_at, memo: _, ...record }) => ({
            ...record,
            import_id: record.source === 'eamusement' ? IMPORT_ID : null,
            recorded_at: updated_at,
        })),
    )
    insert(
        'user_record_revision',
        [admin, member].map(({ id }) => ({ user_id: id, revision: 1, updated_at: hoursAgo(1) })),
    )
    insert('board_post', posts)
    insert(
        'board_comment',
        Array.from({ length: COMMENT_COUNT }, (_, index) => ({
            id: createId(5, index + 1),
            post_id: createId(2, NOTICE_COUNT + 1),
            author_id: (USERS[index % AUTHOR_COUNT] ?? member).id,
            content: `댓글 ${index + 1}`,
            created_at: hoursAgo(10 - index / 10),
        })),
    )
})()
database.close()

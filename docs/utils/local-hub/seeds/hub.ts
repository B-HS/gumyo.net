import { getSessionToken, HUB_ONLY_ACCOUNTS } from '../accounts'
import { toSqlText } from '../database'
import { createLongArticle, createLongPost, createLongReport } from './documents'

export const SEED_USER_ID = 'compare-user-normal'
const SEED_HUB_ONLY_IDS = { editor: 'compare-user-editor', operator: 'compare-user-operator', staff: 'compare-user-staff' }
const SEED_USER_GITHUB_ID = 6006
const STAFF_ROLE = 'editor,operator'
const QUOTA_BYTES = 1024 ** 3
const PICTURE_ASSET_ID = 2
const HIDDEN_GROUP_ID = 'local-group-hidden'
const SEED_GROUP_COLORS = { 'compare-group-home': 'bg-blue-500', 'compare-group-work': 'bg-red-500', 'compare-group-admin': 'bg-green-500' }
const OTHER_GROUPS = [
    { id: 'local-group-orange', name: '운영', color: 'bg-orange-500', day: -2 },
    { id: 'local-group-amber', name: '학습', color: 'bg-amber-500', day: -2 },
    { id: 'local-group-emerald', name: '건강', color: 'bg-emerald-500', day: -1 },
    { id: 'local-group-indigo', name: '여행', color: 'bg-indigo-500', day: -1 },
    { id: 'local-group-purple', name: '모임', color: 'bg-purple-500', day: 1 },
    { id: 'local-group-pink', name: '기념일', color: 'bg-pink-500', day: 2 },
    { id: 'local-group-hex', name: '모르는 색', color: '#ff0000', day: 2 },
]
const WEEKLY = toSqlText('{"freq": "WEEKLY", "interval": 1}')

const FIRST_POST_ID = 8
const POST_COUNT = 30
const DAYS_BETWEEN_POSTS = 3
const CATEGORY_COUNT = 2
const TAG_COUNT = 2
const LONG_POST_ID = FIRST_POST_ID + POST_COUNT
const LOG_COUNT = 12
const LOG_TEXTS = [
    '짧은 로그다.',
    '두 문단으로 적은 로그다.\n\n둘째 문단에는 주소를 넣는다. https://example.test/log',
    '한 줄이 화면보다 길어지는 로그다. '.repeat(8).trim(),
]

const FIRST_ARTICLE_ID = 17
const HOURS_BETWEEN_ARTICLES = 5
const ARTICLE_GROUPS = [
    { lang: 'ko', sourceId: 1, count: 24, title: '최근 소식' },
    { lang: 'ja', sourceId: 3, count: 8, title: '最近の記事' },
    { lang: 'en', sourceId: 2, count: 8, title: 'Recent story' },
]
const LONG_ARTICLE_ID = FIRST_ARTICLE_ID + ARTICLE_GROUPS.reduce((total, { count }) => total + count, 0)
const LONG_REPORT_ID = 6
const CITED_ARTICLE_COUNT = 6
const KEYWORDS = ['AI', '반도체', '검색', '브라우저', '데이터베이스', '보안', '접근성', '글꼴', '배포', '캐시', '번역', '테스트']

type HubData = { ownerId: string; pictureUrl: string; thumbnail: Buffer; hasTrender: boolean }

const createNumbers = (count: number) => Array.from({ length: count }, (_, index) => index + 1)

const createInsert = (table: string, columns: string[], rows: (string | number)[][]) =>
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES\n${rows.map((values) => `(${values.join(', ')})`).join(',\n')};`

const createStaffRows = () =>
    HUB_ONLY_ACCOUNTS.filter(({ role }) => role === 'staff').map(({ role, name, email }) => [
        toSqlText(SEED_HUB_ONLY_IDS[role]),
        toSqlText(name),
        toSqlText(email),
        1,
        toSqlText(STAFF_ROLE),
        0,
    ])

/** The hub signs nobody in by their email, so everybody who can be chosen at the stand-in for GitHub needs their account there. */
const createGithubRows = () =>
    [
        { role: 'user', userId: SEED_USER_ID, githubId: SEED_USER_GITHUB_ID },
        ...HUB_ONLY_ACCOUNTS.map(({ role, githubId }) => ({ role, userId: SEED_HUB_ONLY_IDS[role], githubId })),
    ].map(({ role, userId, githubId }) => [
        toSqlText(`local-github-${role}`),
        toSqlText(String(githubId)),
        "'github'",
        toSqlText(userId),
        'NOW()',
        'NOW()',
    ])

const createAccountData = (ownerId: string) => [
    createInsert('user', ['id', 'name', 'email', 'email_verified', 'role', 'banned'], createStaffRows()),
    createInsert('account', ['id', 'account_id', 'provider_id', 'user_id', 'created_at', 'updated_at'], createGithubRows()),
    `UPDATE user SET image = NULL, timezone = 'Asia/Seoul', storage_quota_bytes = ${QUOTA_BYTES};`,
    createInsert(
        'session',
        ['id', 'token', 'user_id', 'expires_at', 'created_at', 'updated_at'],
        [
            { role: 'admin', userId: ownerId } as const,
            ...HUB_ONLY_ACCOUNTS.map(({ role }) => ({ role, userId: SEED_HUB_ONLY_IDS[role] })),
            { role: 'user', userId: SEED_USER_ID } as const,
        ].map(({ role, userId }) => [
            toSqlText(`local-session-${role}`),
            toSqlText(getSessionToken(role)),
            toSqlText(userId),
            "'2036-01-01'",
            'NOW()',
            'NOW()',
        ]),
    ),
]

const createStorageData = (thumbnail: Buffer) => [
    `UPDATE cloud_assets SET thumbnail_blob = 0x${thumbnail.toString('hex')} WHERE id = ${PICTURE_ASSET_ID};`,
]

const createCalendarData = (ownerId: string) => {
    const at = (day: number, time: string) => `TIMESTAMP(@today + INTERVAL ${day} DAY, '${time}')`
    const events = [
        [ownerId, '디자인 점검', '회의실', at(0, '10:00'), at(0, '11:30'), 0, null, 'compare-group-admin'],
        [ownerId, '배포 준비', null, at(1, '14:00'), at(1, '15:00'), 0, null, 'compare-group-admin'],
        [ownerId, '휴가', null, at(3, '00:00'), at(6, '00:00'), 1, null, null],
        [ownerId, '주간 회의', null, at(-7, '09:30'), at(-7, '10:00'), 0, WEEKLY, 'compare-group-admin'],
        [ownerId, '점심 약속', '시청역', at(0, '12:00'), at(0, '13:00'), 0, null, null],
        [ownerId, '자료 정리', null, at(0, '14:00'), at(0, '15:00'), 0, null, 'compare-group-admin'],
        [ownerId, '코드 검토', null, at(0, '15:30'), at(0, '16:30'), 0, null, 'compare-group-admin'],
        [ownerId, '저녁 모임', '강남역', at(0, '19:00'), at(0, '21:00'), 0, null, null],
        ...OTHER_GROUPS.map(({ id, name, day }) => [ownerId, `${name} 일정`, null, at(day, '16:00'), at(day, '17:00'), 0, null, id] as const),
        [SEED_USER_ID, '검토 회의', '회의실', at(0, '10:00'), at(0, '11:00'), 0, null, 'compare-group-work'],
        [SEED_USER_ID, '치과 예약', null, at(2, '15:00'), at(2, '16:00'), 0, null, 'compare-group-home'],
        [SEED_USER_ID, '가족 여행', '부산', at(4, '00:00'), at(7, '00:00'), 1, null, 'compare-group-home'],
        [SEED_USER_ID, '운동', null, at(-14, '19:00'), at(-14, '20:00'), 0, WEEKLY, null],
        [SEED_USER_ID, '숨긴 그룹의 일정', null, at(0, '16:00'), at(0, '17:00'), 0, null, HIDDEN_GROUP_ID],
    ] as const
    const toText = (value: string | null) => (value === null ? 'NULL' : toSqlText(value))
    return [
        'SET @today = DATE(NOW() + INTERVAL 9 HOUR);',
        "UPDATE calendar_group SET is_visible = 1 WHERE id = 'compare-group-home';",
        ...Object.entries(SEED_GROUP_COLORS).map(
            ([id, color]) => `UPDATE calendar_group SET color = ${toSqlText(color)} WHERE id = ${toSqlText(id)};`,
        ),
        createInsert(
            'calendar_group',
            ['id', 'user_id', 'name', 'color', 'sort_order', 'is_visible'],
            [
                [toSqlText(HIDDEN_GROUP_ID), toSqlText(SEED_USER_ID), "'숨긴 그룹'", "'bg-purple-500'", 2, 0],
                ...OTHER_GROUPS.map(({ id, name, color }, index) => [
                    toSqlText(id),
                    toSqlText(ownerId),
                    toSqlText(name),
                    toSqlText(color),
                    index + 1,
                    1,
                ]),
            ],
        ),
        createInsert(
            'calendar_event',
            ['id', 'user_id', 'uid', 'summary', 'location', 'dtstart', 'dtend', 'is_all_day', 'rrule', 'group_id', 'dtstamp'],
            events.map(([userId, summary, location, start, end, isAllDay, rule, groupId], index) => [
                `'local-event-${index + 1}'`,
                toSqlText(userId),
                `'local-${index + 1}'`,
                toSqlText(summary),
                toText(location),
                start,
                end,
                isAllDay,
                rule ?? 'NULL',
                toText(groupId),
                'NOW()',
            ]),
        ),
    ]
}

const createBlogData = (ownerId: string, pictureUrl: string) => {
    const shortPosts = createNumbers(POST_COUNT).map((order) => ({
        order,
        id: FIRST_POST_ID + order - 1,
        title: `지난 글 ${order}`,
        body: `## 지난 글 ${order}\n\n목록을 넘기는 화면을 비교하려고 넣은 글이다.\n\n- 하나\n- 둘\n`,
        date: `TIMESTAMP('2026-01-31' - INTERVAL ${order * DAYS_BETWEEN_POSTS} DAY)`,
    }))
    const posts = [
        ...shortPosts,
        { order: 0, id: LONG_POST_ID, title: '목차가 있는 긴 글', body: createLongPost(pictureUrl), date: "TIMESTAMP('2026-01-30')" },
    ]
    return [
        createInsert(
            'posts',
            ['postId', 'categoryId', 'title', 'description', 'views', 'isPublished', 'created_at', 'updated_at', 'published_at'],
            posts.map(({ order, id, title, body, date }) => [
                id,
                (order % CATEGORY_COUNT) + 1,
                toSqlText(title),
                toSqlText(body),
                order,
                1,
                date,
                date,
                date,
            ]),
        ),
        createInsert(
            'post_tags',
            ['postId', 'tagId'],
            posts.map(({ order, id }) => [id, (order % TAG_COUNT) + 1]),
        ),
        createInsert(
            'messages',
            ['id', 'userId', 'body', 'created_at', 'updated_at'],
            createNumbers(LOG_COUNT).map((order) => {
                const date = `TIMESTAMP('2026-02-28' - INTERVAL ${order} DAY)`
                return [`'local-message-${order}'`, toSqlText(ownerId), toSqlText(LOG_TEXTS[order % LOG_TEXTS.length] ?? ''), date, date]
            }),
        ),
    ]
}

const createTrenderData = (pictureUrl: string) => {
    const articles = ARTICLE_GROUPS.flatMap(({ count, ...group }) => createNumbers(count).map((order) => ({ ...group, order }))).map(
        (article, index) => ({ ...article, index, id: FIRST_ARTICLE_ID + index }),
    )
    return [
        'SET @midnight = TIMESTAMP(DATE(NOW()));',
        createInsert(
            'trender_articles',
            ['id', 'source_id', 'url', 'lang', 'title_original', 'content_original', 'published_at', 'fetched_at', 'sort_at'],
            articles.map(({ id, order, lang, sourceId, title }) => {
                const date = `@midnight - INTERVAL ${order * HOURS_BETWEEN_ARTICLES} HOUR`
                return [
                    id,
                    sourceId,
                    toSqlText(`https://news.example.test/${id}`),
                    toSqlText(lang),
                    toSqlText(`${title} ${order}`),
                    toSqlText(`<p>${title} ${order}</p>`),
                    date,
                    `${date} + INTERVAL 10 MINUTE`,
                    date,
                ]
            }),
        ),
        createInsert(
            'trender_article_keywords',
            ['article_id', 'keyword'],
            articles.flatMap(({ id, index }) =>
                KEYWORDS.filter((_, position) => index % (position + 1) === 0).map((keyword) => [id, toSqlText(keyword)]),
            ),
        ),
        createInsert(
            'trender_articles',
            ['id', 'source_id', 'url', 'lang', 'title_original', 'content_original', 'published_at', 'fetched_at', 'sort_at'],
            [
                [
                    LONG_ARTICLE_ID,
                    1,
                    toSqlText(`https://news.example.test/${LONG_ARTICLE_ID}`),
                    "'ko'",
                    "'코드와 표가 있는 긴 기사'",
                    toSqlText(createLongArticle(pictureUrl)),
                    "'2026-10-30 00:00:00'",
                    "'2026-10-30 00:30:00'",
                    "'2026-10-30 00:00:00'",
                ],
            ],
        ),
        createInsert(
            'trender_reports',
            ['id', 'kind', 'lang', 'period_start', 'period_end', 'title', 'markdown', 'created_at'],
            [
                [
                    LONG_REPORT_ID,
                    "'weekly'",
                    "'ko'",
                    "'2026-10-20'",
                    "'2026-10-26'",
                    "'인용이 많은 긴 리포트'",
                    toSqlText(createLongReport(pictureUrl)),
                    "'2026-10-27 00:00:00'",
                ],
            ],
        ),
        createInsert(
            'trender_report_items',
            ['report_id', 'citation_number', 'article_id'],
            createNumbers(CITED_ARTICLE_COUNT).map((number) => [LONG_REPORT_ID, number, number]),
        ),
    ]
}

export const createHubData = ({ ownerId, pictureUrl, thumbnail, hasTrender }: HubData) =>
    [
        ...createAccountData(ownerId),
        ...createStorageData(thumbnail),
        ...createCalendarData(ownerId),
        ...createBlogData(ownerId, pictureUrl),
        ...(hasTrender ? createTrenderData(pictureUrl) : []),
    ].join('\n')

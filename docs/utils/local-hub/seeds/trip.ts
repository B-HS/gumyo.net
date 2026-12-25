import { resolve } from 'node:path'
import { hashPassword } from 'better-auth/crypto'
import { SQL } from 'bun'
import { ACCOUNTS, getSessionToken, PASSWORD } from '../accounts'

type Created = { id: string }
type Template = { title: string; destination: string }
type RichText = { type: string; attrs?: Record<string, number>; content?: RichText[]; text?: string }
type TripTools = {
    createTripFromTemplate: (ownerId: string, template: Template) => Promise<Created>
    updateShareSettings: (tripId: string, input: { isPublic: boolean; slug?: string }) => Promise<unknown>
}
type LikeTools = { setTripLike: (tripId: string, userId: string, liked: boolean) => Promise<unknown> }
type PostValues = { boardKey: string; title: string; body: RichText; tripId: string | null }
type BoardTools = { createPost: (authorId: string, values: PostValues) => Promise<Created> }
type CommentTools = {
    createComment: (postId: string, authorId: string, values: { parentId: string | null; body: string }) => Promise<Created>
}
type AiTools = { saveAiKey: (userId: string, provider: string, secret: string) => Promise<void> }
type TemplateTools = { tripTemplateSchema: { parse: (input: unknown) => Template } }

const POST_COUNT = 23
const COMMENT_COUNT = 5
const TRIP_ID_GROUP = 10
const FREE_POST_ID_GROUP = 20
const QUESTION_ID_GROUP = 21
const REVIEW_ID_GROUP = 22
const OTHER_ID_GROUP = 90
const SESSION_EXPIRES_AT = '2036-01-01 00:00:00'
const LEGAL_DOCUMENTS = ['terms', 'privacy'] as const
const NEXT_TRIP_IN_DAYS = 30
const CHECKED_COUNT = 3
const AI_KEY = 'sk-local-hub-only-0123'

const [pictureUrl = ''] = Bun.argv.slice(2)

const load = async <Tools>(path: string): Promise<Tools> => import(resolve(process.cwd(), path))

const createId = (group: number, index: number) => `00000000-0000-4000-8${String(group).padStart(3, '0')}-${String(index).padStart(12, '0')}`

const USERS = [
    { id: createId(1, 1), role: 'admin', sessionRole: 'admin', image: null, ...ACCOUNTS.admin },
    { id: createId(1, 2), role: 'user', sessionRole: 'user', image: pictureUrl, ...ACCOUNTS.user },
    { id: createId(1, 3), role: 'user', sessionRole: null, image: null, name: '다른 사용자', email: 'other@example.test', username: 'local.other' },
    {
        id: createId(1, 4),
        role: 'user',
        sessionRole: null,
        image: null,
        name: '차단된 사용자',
        email: 'blocked@example.test',
        username: 'local.blocked',
    },
] as const
const [admin, member, other, blocked] = USERS

const text = (value: string): RichText => ({ type: 'text', text: value })
const paragraph = (value: string): RichText => ({ type: 'paragraph', content: [text(value)] })
const createBody = (title: string): RichText => ({
    type: 'doc',
    content: [
        { type: 'heading', attrs: { level: 2 }, content: [text(title)] },
        paragraph('본문 첫 문단이다. 줄바꿈과 여백을 비교하려고 두 줄이 넘는 길이로 적었다. 좁은 화면에서는 세 줄이 된다.'),
        { type: 'bulletList', content: ['하나', '둘', '셋'].map((item) => ({ type: 'listItem', content: [paragraph(item)] })) },
        { type: 'blockquote', content: [paragraph('인용한 문장')] },
    ],
})

const sql = new SQL(process.env.DATABASE_URL ?? '')
const password = await hashPassword(PASSWORD)
const { TERMS_VERSION, PRIVACY_VERSION } = await load<{ TERMS_VERSION: string; PRIVACY_VERSION: string }>('shared/constant/legal.ts')
const versions = { terms: TERMS_VERSION, privacy: PRIVACY_VERSION }

for (const [index, { id, role, sessionRole, image, name, email, username }] of USERS.entries()) {
    await sql`
        INSERT INTO trip_user (id, name, email, email_verified, username, display_username, image, role, bio)
        VALUES (${id}, ${name}, ${email}, 1, ${username}, ${username}, ${image}, ${role}, '여행을 좋아한다')`
    await sql`
        INSERT INTO trip_account (id, account_id, provider_id, user_id, password, updated_at)
        VALUES (${createId(2, index + 1)}, ${id}, 'credential', ${id}, ${password}, NOW())`
    for (const [order, document] of LEGAL_DOCUMENTS.entries()) {
        await sql`
            INSERT INTO trip_user_consent (id, user_id, document, version)
            VALUES (${createId(3, index * LEGAL_DOCUMENTS.length + order + 1)}, ${id}, ${document}, ${versions[document]})`
    }
    if (sessionRole !== null) {
        await sql`
            INSERT INTO trip_session (id, expires_at, token, updated_at, user_id)
            VALUES (${createId(4, index + 1)}, ${SESSION_EXPIRES_AT}, ${getSessionToken(sessionRole)}, NOW(), ${id})`
    }
}

const [
    { createTripFromTemplate, updateShareSettings },
    { setTripLike },
    { createPost },
    { createComment },
    { saveAiKey },
    { tripTemplateSchema },
    example,
] = await Promise.all([
    load<TripTools>('entities/trip/trip.repository.ts'),
    load<LikeTools>('entities/trip/trip.repository.likes.ts'),
    load<BoardTools>('entities/community/community.repository.ts'),
    load<CommentTools>('entities/community/community.repository.comments.ts'),
    load<AiTools>('entities/ai/ai.repository.ts'),
    load<TemplateTools>('shared/lib/trip-template.ts'),
    load<{ MODEL_EXAMPLE_TRIP_TEMPLATE: Template }>('shared/constant/template/model-example.ts'),
])
const template = tripTemplateSchema.parse(example.MODEL_EXAMPLE_TRIP_TEMPLATE)

const ids = { reserved: '', count: 0 }
const createRandomId = () => {
    const { reserved } = ids
    ids.reserved = ''
    if (reserved !== '') return reserved
    ids.count += 1
    return createId(OTHER_ID_GROUP, ids.count)
}
Object.defineProperty(crypto, 'randomUUID', { value: createRandomId })

const createTrip = async (index: number, ownerId: string, title: string, slug?: string) => {
    ids.reserved = createId(TRIP_ID_GROUP, index)
    const { id } = await createTripFromTemplate(ownerId, { ...template, title })
    if (slug !== undefined) await updateShareSettings(id, { isPublic: true, slug })
    return id
}

const publicTripId = await createTrip(1, member.id, template.title, 'local-public')
const adminTripId = await createTrip(2, admin.id, '관리자의 공개 여행', 'local-admin')
const privateTripId = await createTrip(3, member.id, '비공개 여행')
const currentTripId = await createTrip(4, other.id, '이번 주에 떠나는 여행', 'local-current')
await sql`
    INSERT INTO trip_member (trip_id, user_id, role)
    VALUES (${adminTripId}, ${member.id}, 'editor'), (${currentTripId}, ${admin.id}, 'viewer')`
await setTripLike(publicTripId, admin.id, true)
await setTripLike(publicTripId, other.id, true)

const moveTrip = async (tripId: string, daysFromToday: number) => {
    await sql`UPDATE trip_day SET date = DATE(NOW() + INTERVAL 9 HOUR) + INTERVAL (day_index + ${daysFromToday}) DAY WHERE trip_id = ${tripId}`
    await sql`
        UPDATE trip_trip SET
            end_date = DATE(NOW() + INTERVAL 9 HOUR) + INTERVAL (DATEDIFF(end_date, start_date) + ${daysFromToday}) DAY,
            start_date = DATE(NOW() + INTERVAL 9 HOUR) + INTERVAL ${daysFromToday} DAY
        WHERE id = ${tripId}`
}
await moveTrip(currentTripId, 0)
await moveTrip(privateTripId, -1)
await moveTrip(adminTripId, NEXT_TRIP_IN_DAYS)

for (const [age, id] of [publicTripId, currentTripId, adminTripId, privateTripId].entries()) {
    await sql`UPDATE trip_trip SET created_at = NOW() - INTERVAL ${age + 1} HOUR, updated_at = NOW() - INTERVAL ${age + 1} HOUR WHERE id = ${id}`
}

const createDatedPost = async (group: number, index: number, authorId: string, values: PostValues) => {
    ids.reserved = createId(group, index)
    const { id } = await createPost(authorId, values)
    await sql`UPDATE trip_post SET created_at = NOW() - INTERVAL ${index * 5} HOUR, updated_at = NOW() - INTERVAL ${index * 5} HOUR WHERE id = ${id}`
    return id
}

const authors = [member, admin, other]
for (const index of Array.from({ length: POST_COUNT }, (_, order) => order + 1)) {
    const title = `자유 글 ${index}. 제목이 긴 글은 목록에서 어떻게 줄어드는지 본다`
    await createDatedPost(FREE_POST_ID_GROUP, index, (authors[index % authors.length] ?? member).id, {
        boardKey: 'free',
        title,
        body: createBody(title),
        tripId: null,
    })
}
const questionId = await createDatedPost(QUESTION_ID_GROUP, 1, member.id, {
    boardKey: 'qna',
    title: '환승 시간은 얼마나 두면 되나요',
    body: createBody('환승 질문'),
    tripId: null,
})
await createDatedPost(REVIEW_ID_GROUP, 1, admin.id, {
    boardKey: 'review',
    title: '타이베이 후기',
    body: createBody('다녀온 이야기'),
    tripId: publicTripId,
})
for (const index of Array.from({ length: COMMENT_COUNT }, (_, order) => order + 1)) {
    const { id } = await createComment(questionId, (authors[index % authors.length] ?? admin).id, { parentId: null, body: `답변 ${index}` })
    await sql`UPDATE trip_comment SET created_at = NOW() - INTERVAL ${COMMENT_COUNT - index} MINUTE WHERE id = ${id}`
}

const blockedTitle = '차단된 사용자가 쓴 글'
const blockedPostId = await createDatedPost(FREE_POST_ID_GROUP, POST_COUNT + 1, blocked.id, {
    boardKey: 'free',
    title: blockedTitle,
    body: createBody(blockedTitle),
    tripId: null,
})
const { id: blockedCommentId } = await createComment(createId(FREE_POST_ID_GROUP, 1), blocked.id, { parentId: null, body: '차단된 사용자의 댓글' })
await sql`INSERT INTO trip_user_block (blocker_id, blocked_id) VALUES (${member.id}, ${blocked.id})`
await sql`
    INSERT INTO trip_report (id, reporter_id, kind, target_id, reason, memo, created_at) VALUES
        (${createId(5, 1)}, ${member.id}, 'post', ${blockedPostId}, 'spam', '같은 광고를 여러 번 올린다', NOW() - INTERVAL 1 HOUR),
        (${createId(5, 2)}, ${member.id}, 'comment', ${blockedCommentId}, 'harassment', NULL, NOW() - INTERVAL 2 HOUR),
        (${createId(5, 3)}, ${other.id}, 'user', ${blocked.id}, 'other', '사용자 신고', NOW() - INTERVAL 3 HOUR)`
await sql`INSERT INTO trip_favorite (user_id, trip_id) VALUES (${member.id}, ${privateTripId})`
await sql`
    INSERT INTO trip_schedule_check (schedule_item_id, user_id)
    SELECT item.id, ${member.id} FROM trip_schedule_item item INNER JOIN trip_day day ON day.id = item.day_id
    WHERE day.trip_id = ${privateTripId} ORDER BY day.day_index, item.sort_order LIMIT ${CHECKED_COUNT}`
await sql`
    INSERT INTO trip_booking_check (booking_id, user_id)
    SELECT id, ${member.id} FROM trip_booking WHERE trip_id = ${privateTripId} ORDER BY sort_order LIMIT ${CHECKED_COUNT}`
await sql`
    INSERT INTO trip_day_memo (day_id, user_id, content)
    SELECT id, ${member.id}, '공항에서 유심을 받는다' FROM trip_day WHERE trip_id = ${privateTripId} ORDER BY day_index LIMIT 1`
await saveAiKey(member.id, 'openai', AI_KEY)
await sql.close()
process.exit(0)

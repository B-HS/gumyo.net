import { deflateSync } from 'node:zlib'

const PORT = Number(process.env.MOCK_PORT ?? 3968)
const DEFAULT_FILLER_COUNT = 30
const FILLER_COUNT = Number(process.env.MOCK_FILLER_COUNT ?? DEFAULT_FILLER_COUNT)
const NO_SNIPPET_INTERVAL = 7
const NOW = Date.now()
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const MAX_SCOPES = 400
const MAX_LOG = 5000
const SESSION_COOKIE_NAME = 'better-auth.session_token'

type EmailAddress = { name: string; address: string }
type Account = {
    id: number
    provider: 'gmail' | 'naver' | 'daum' | 'imap'
    email: string
    displayName: string | null
    signature: string | null
    isActive: boolean
    savesAttachments: boolean
    lastSyncAt: string | null
    lastSyncStatus: string | null
    createdAt: string
    updatedAt: string
}
type Folder = {
    id: number
    accountId: number
    name: string
    type: 'inbox' | 'sent' | 'drafts' | 'trash' | 'spam' | 'archive' | 'custom'
    parentId: number | null
    extraUnread: number
    extraCount: number
}
type Attachment = {
    id: number
    filename: string | null
    mimeType: string | null
    sizeBytes: number | null
    isInline: boolean
    contentId: string | null
    assetId?: number
    assetFolderId?: string
}
type Message = {
    id: number
    accountId: number
    folderId: number
    subject: string | null
    snippet: string | null
    fromAddress: EmailAddress | null
    toAddresses: EmailAddress[]
    ccAddresses: EmailAddress[]
    bccAddresses: EmailAddress[]
    isRead: boolean
    isStarred: boolean
    isDraft: boolean
    hasAttachments: boolean
    sentAt: string | null
    receivedAt: string | null
    threadId: string | null
    messageIdHeader: string | null
    inReplyTo: string | null
    body: string
    attachments: Attachment[]
}
type AiSession = {
    id: string
    provider: 'codex' | 'anthropic' | 'ollama'
    modelId: string
    title: string | null
    featureKey: string | null
    promptIds: number[] | null
    lastMessageAt: string | null
    createdAt: string
    updatedAt: string
}
type AiMessage = {
    id: number
    sessionId: string
    role: 'user' | 'assistant'
    content: string
    modelId: string | null
    inputTokens: number | null
    outputTokens: number | null
    durationMs: number | null
    createdAt: string
}
type State = {
    accounts: Account[]
    folders: Folder[]
    messages: Message[]
    aiSessions: AiSession[]
    aiMessages: AiMessage[]
    nextId: number
    touchedAt: number
}

const iso = (offsetMs: number) => new Date(NOW - offsetMs).toISOString()

export const MESSAGE_IDS = {
    thread: 1001,
    rich: 1003,
    wide: 1004,
    text: 1005,
    longSubject: 1002,
    noSubject: 1006,
} as const

const ME: EmailAddress = { name: '홍길동', address: 'me@gmail.example' }
const PEOPLE = {
    minji: { name: '김민지', address: 'minji.kim@sharp-studio.example' },
    junho: { name: '이준호', address: 'junho.lee@sharp-studio.example' },
    git: { name: 'Example Git', address: 'noreply@git.example' },
    alexandria: {
        name: 'Alexandria Montgomery-Vanderbilt (Global Partnerships & Developer Relations)',
        address: 'alexandria.montgomery-vanderbilt@partners.enterprise.example',
    },
    seoyeon: { name: '박서연', address: 'seoyeon.park@gmail.example' },
    deploy: { name: 'Example Deploy', address: 'notifications@deploy.example' },
    pay: { name: 'Example Pay', address: 'noreply@pay.example' },
    status: { name: '', address: 'alerts@status.example' },
    woojin: { name: '최우진', address: 'woojin.choi@company.example' },
    issues: { name: 'Example Issues', address: 'notifications@issues.example' },
    card: { name: '예시카드', address: 'noreply@card.example' },
    design: { name: 'Design Weekly', address: 'digest@designweekly.example' },
} satisfies Record<string, EmailAddress>

const svgDataUri = (label: string, width: number, height: number, fill: string) =>
    `data:image/svg+xml;base64,${Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${fill}"/><text x="${width / 2}" y="${height / 2 + 8}" font-family="sans-serif" font-size="24" text-anchor="middle" fill="#111">${label}</text></svg>`,
    ).toString('base64')}`

const RICH_BODY = `<html><head><style><!-- .rich-table { border-collapse: collapse } --></style></head><body><div>
<p>안녕하세요 길동님,</p>
<p>이번 주 <strong>디자인 시스템 전환</strong> 진행 상황을 정리했습니다. 아래 표와 첨부 파일을 확인해 주세요. 본문 폭 안에서 한글 문장이 자연스럽게 줄바꿈되는지 보기 위해 충분히 긴 문장을 적어 둡니다.</p>
<table class="rich-table" border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse">
<thead><tr><th>화면</th><th>상태</th><th>담당</th><th>비고</th></tr></thead>
<tbody>
<tr><td>메일 목록</td><td>완료</td><td>김민지</td><td>서브 바 높이 40px</td></tr>
<tr><td>메일 상세</td><td>검토 중</td><td>이준호</td><td>인용 접기 확인 필요</td></tr>
<tr><td>AI 패널</td><td>진행 중</td><td>홍길동</td><td>마크다운 표 가로 스크롤</td></tr>
</tbody>
</table>
<p>본문 이미지(인라인 cid):</p>
<p><img src="cid:chart-001@sharp" alt="주간 차트" width="480"></p>
<p>데이터 URI 이미지:</p>
<p><img src="${svgDataUri('preview', 640, 240, '#8fb39a')}" alt="미리보기"></p>
<ul><li>사이드바 순서 편집</li><li>계정 스위처 정렬</li><li>보기 방식 3종</li></ul>
<p>감사합니다.<br>김민지 드림</p>
<div style="display:none">HIDDEN-TEXT</div><script>HIDDEN-SCRIPT</script><noscript>HIDDEN-NOSCRIPT</noscript>
<div class="gmail_quote"><p>2026년 12월 10일 (수) 오후 3:12, 홍길동 &lt;me@gmail.example&gt;님이 작성:</p>
<blockquote style="margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex">
<p>민지님, 이번 주 진행 상황 공유 부탁드립니다.</p>
<blockquote style="margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex"><p>지난주 회의록은 공유 폴더에 올려 두었습니다.</p></blockquote>
</blockquote></div>
</div></body></html>`

const WIDE_BODY = `<table width="960" cellpadding="0" cellspacing="0" style="width:960px;background:#f4f4f4;font-family:Arial,sans-serif">
<tr><td colspan="3" style="padding:24px;background:#222;color:#fff;font-size:22px">Design Weekly — Issue #142</td></tr>
<tr><td colspan="3"><img src="https://images.newsletter.example/banner-960.png" width="960" height="200" alt="banner (remote, blocked)"></td></tr>
<tr>
<td style="width:320px;padding:16px;vertical-align:top"><h3>Grid systems</h3><p>Fixed-width newsletter tables are wider than the reading pane. The pane should scroll horizontally instead of stretching the page.</p></td>
<td style="width:320px;padding:16px;vertical-align:top"><h3>Type scale</h3><p>12 / 14 / 16 / 20 / 24. Line height 1.6 for body copy.</p></td>
<td style="width:320px;padding:16px;vertical-align:top"><h3>Color tokens</h3><p>Neutral palette, signal accent, destructive red.</p></td>
</tr>
<tr><td colspan="3" style="padding:16px"><table border="1" cellpadding="4" style="border-collapse:collapse;width:100%"><tr>${Array.from({ length: 12 }, (_, index) => `<th>Column ${index + 1}</th>`).join('')}</tr><tr>${Array.from({ length: 12 }, (_, index) => `<td>value-${index + 1}-with-long-text</td>`).join('')}</tr></table></td></tr>
<tr><td colspan="3" style="padding:16px;font-size:11px;color:#666">You are receiving this because you subscribed. <a href="https://designweekly.example/unsubscribe">Unsubscribe</a></td></tr>
</table>`

const TEXT_BODY = `길동님 안녕하세요.

텍스트 전용 메일입니다. HTML 본문이 없고 bodyText 만 있습니다.
줄바꿈이 그대로 보여야 하고, 아주 긴 URL 도 줄바꿈되어야 합니다:
https://docs.sharp-studio.example/very/long/path/that/should/wrap/inside/the/detail/pane/without/overflowing/the/viewport?query=string&and=more

- 항목 하나
- 항목 둘

> 인용처럼 보이는 줄

감사합니다.
이준호`

const simpleBody = (subject: string | null, sender: EmailAddress | null) =>
    `<p>${sender?.name || sender?.address || '발신자'} 님이 보낸 메일입니다.</p><p>${subject ?? '(제목 없음)'} — 본문 첫 문단입니다. 목록의 미리보기와 상세 본문이 같은 내용을 보여 주는지 확인합니다.</p><p>두 번째 문단입니다.</p>`

const toSnippet = (html: string) =>
    html
        .replace(/<style[\s\S]*?<\/style>/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 140)

const INBOX_SPECS: {
    id?: number
    from: EmailAddress | null
    subject: string | null
    ago: number
    read?: boolean
    starred?: boolean
    attach?: boolean
    body?: string
    thread?: string
}[] = [
    { id: 1001, from: PEOPLE.junho, subject: 'Re: 사이드바 순서 편집 리뷰 요청', ago: 3 * MINUTE, read: false, thread: 'thread-reorder' },
    {
        id: 1002,
        from: PEOPLE.alexandria,
        subject:
            '[긴 제목] 2026년 4분기 디자인 시스템 전환 작업 보고와 다음 분기 계획, 그리고 남은 이슈 정리에 관한 아주 긴 제목의 메일입니다 — 줄임표 처리 확인',
        ago: 17 * MINUTE,
        read: false,
        starred: true,
    },
    {
        id: 1003,
        from: PEOPLE.minji,
        subject: '주간 회의 자료 — 디자인 시스템 전환 현황',
        ago: 45 * MINUTE,
        read: false,
        attach: true,
        body: RICH_BODY,
        starred: true,
    },
    {
        id: 1004,
        from: PEOPLE.design,
        subject: 'Design Weekly #142: Grid systems, type scale and color tokens',
        ago: 95 * MINUTE,
        read: true,
        body: WIDE_BODY,
    },
    { id: 1005, from: PEOPLE.junho, subject: '텍스트 전용 메일 확인', ago: 3 * HOUR, read: true, body: TEXT_BODY },
    { id: 1006, from: PEOPLE.status, subject: null, ago: 5 * HOUR, read: false },
    { from: PEOPLE.git, subject: '[sharpening] Your weekly digest: 12 new pull requests need review', ago: 7 * HOUR, read: true },
    { from: PEOPLE.seoyeon, subject: '주말 일정 공유해요 🙂 아님 그냥 텍스트', ago: 9 * HOUR, read: false },
    { from: PEOPLE.deploy, subject: 'Deployment ready: mail-redesign (preview)', ago: 20 * HOUR, read: true },
    { from: PEOPLE.minji, subject: '회의록: 12월 2주차 디자인 리뷰', ago: 26 * HOUR, read: true, attach: true },
    { from: null, subject: '발신자 정보가 없는 메일', ago: 30 * HOUR, read: true },
    { from: PEOPLE.pay, subject: '[Example Pay] 결제 완료 안내 — 주문번호 0000000000000000', ago: 2 * DAY, read: true, attach: true },
    {
        from: PEOPLE.woojin,
        subject: 'AVeryLongUnbrokenSubjectLineWithoutAnySpacesToCheckOverflowBehaviourInTheMailListRow',
        ago: 2 * DAY + 3 * HOUR,
        read: false,
    },
    { from: PEOPLE.issues, subject: 'SHARP-412 사이드바 머리 아래 선이 목록 서브 바와 어긋남', ago: 3 * DAY, read: true, starred: true },
    { from: PEOPLE.card, subject: '12월 카드 명세서가 도착했어요', ago: 4 * DAY, read: true },
    { from: PEOPLE.minji, subject: '회의 일정 변경 안내 (12/18 → 12/19)', ago: 5 * DAY, read: true },
    { from: PEOPLE.git, subject: '[mail] CI failed on feat/new-layout', ago: 6 * DAY, read: false },
]

const FILLER_SUBJECTS = [
    '분기 OKR 초안 검토 부탁드립니다',
    'Invoice #INV-2026-1204 for December',
    '팀 점심 메뉴 투표',
    'Security alert: new sign-in from Chrome on macOS',
    '디자인 토큰 v2 변경 사항',
    'Your subscription renews in 3 days',
    '오프사이트 장소 후보 정리',
    'Weekly report — 49주차',
    '접근성 점검 결과 공유',
    'Re: 이미지 첨부 확인 부탁드립니다',
    '배포 일정 조율',
    'Newsletter: what we shipped in November',
    '세금계산서 발행 안내',
    '회의 참석 여부 회신 부탁드립니다',
]
const FILLER_SENDERS = [PEOPLE.junho, PEOPLE.git, PEOPLE.seoyeon, PEOPLE.deploy, PEOPLE.minji, PEOPLE.woojin, PEOPLE.issues, PEOPLE.card]

const THREAD_SPECS: { id: number; from: EmailAddress; to: EmailAddress[]; ago: number; folder: 'inbox' | 'sent'; read: boolean; text: string }[] = [
    {
        id: 1101,
        from: ME,
        to: [PEOPLE.junho, PEOPLE.minji],
        ago: 3 * DAY,
        folder: 'sent',
        read: true,
        text: '사이드바 순서 편집 기능 리뷰 부탁드립니다. 드래그와 키보드 모두 지원합니다.',
    },
    {
        id: 1102,
        from: PEOPLE.junho,
        to: [ME],
        ago: 2 * DAY + 5 * HOUR,
        folder: 'inbox',
        read: true,
        text: '확인했습니다. 손잡이 터치 영역이 조금 작아 보입니다.',
    },
    {
        id: 1103,
        from: PEOPLE.minji,
        to: [ME, PEOPLE.junho],
        ago: DAY + 2 * HOUR,
        folder: 'inbox',
        read: true,
        text: '키보드로 옮길 때 안내 문구가 두 번 읽히는 것 같아요.',
    },
    {
        id: 1104,
        from: ME,
        to: [PEOPLE.junho, PEOPLE.minji],
        ago: 6 * HOUR,
        folder: 'inbox',
        read: true,
        text: '두 가지 모두 고쳤습니다. 다시 확인 부탁드립니다.',
    },
]

const createSeed = (): State => {
    const accounts: Account[] = [
        {
            id: 11,
            provider: 'gmail',
            email: 'me@gmail.example',
            displayName: '개인 Gmail',
            signature: '홍길동 드림\nSharp Studio · 프런트엔드',
            isActive: true,
            savesAttachments: true,
            lastSyncAt: iso(3 * MINUTE),
            lastSyncStatus: 'success',
            createdAt: iso(400 * DAY),
            updatedAt: iso(3 * MINUTE),
        },
        {
            id: 12,
            provider: 'naver',
            email: 'me@naver.example',
            displayName: '네이버 메일',
            signature: null,
            isActive: true,
            savesAttachments: false,
            lastSyncAt: iso(2 * HOUR),
            lastSyncStatus: 'error',
            createdAt: iso(300 * DAY),
            updatedAt: iso(2 * HOUR),
        },
        {
            id: 13,
            provider: 'imap',
            email: 'me@very-long-company-domain-name.example',
            displayName: null,
            signature: null,
            isActive: true,
            savesAttachments: false,
            lastSyncAt: iso(25 * MINUTE),
            lastSyncStatus: 'success',
            createdAt: iso(100 * DAY),
            updatedAt: iso(25 * MINUTE),
        },
    ]
    const folderNames: Record<number, Record<Folder['type'], string>> = {
        11: { inbox: 'INBOX', sent: 'SENT', drafts: 'DRAFT', trash: 'TRASH', spam: 'SPAM', archive: 'Archive', custom: '' },
        12: {
            inbox: '받은메일함',
            sent: '보낸메일함',
            drafts: '임시보관함',
            trash: '휴지통',
            spam: '스팸메일함',
            archive: '내게쓴메일함',
            custom: '',
        },
        13: { inbox: 'INBOX', sent: 'Sent', drafts: 'Drafts', trash: 'Trash', spam: 'Junk', archive: 'Archive', custom: '' },
    }
    const folders: Folder[] = []
    for (const account of accounts) {
        const names = folderNames[account.id]
        const base = account.id * 100
        const types: Folder['type'][] = ['inbox', 'sent', 'drafts', 'trash', 'spam', 'archive']
        types.forEach((type, index) =>
            folders.push({ id: base + index + 1, accountId: account.id, name: names[type], type, parentId: null, extraUnread: 0, extraCount: 0 }),
        )
        folders.push({
            id: base + 7,
            accountId: account.id,
            name: '프로젝트/2026 리디자인',
            type: 'custom',
            parentId: null,
            extraUnread: 0,
            extraCount: 0,
        })
        folders.push({
            id: base + 8,
            accountId: account.id,
            name: 'Receipts & Invoices — 영수증 보관용 아주 긴 폴더 이름',
            type: 'custom',
            parentId: null,
            extraUnread: account.id === 11 ? 128 : 0,
            extraCount: account.id === 11 ? 1200 : 0,
        })
    }
    const folderId = (accountId: number, type: Folder['type'], customIndex = 0) =>
        folders.filter((folder) => folder.accountId === accountId && folder.type === type)[customIndex].id

    const messages: Message[] = []
    const push = (partial: Partial<Message> & Pick<Message, 'id' | 'accountId' | 'folderId'>) => {
        const body = partial.body ?? simpleBody(partial.subject ?? null, partial.fromAddress ?? null)
        const isText = body === TEXT_BODY
        messages.push({
            subject: null,
            fromAddress: null,
            toAddresses: [ME],
            ccAddresses: [],
            bccAddresses: [],
            isRead: true,
            isStarred: false,
            isDraft: false,
            hasAttachments: false,
            sentAt: null,
            receivedAt: null,
            threadId: null,
            messageIdHeader: `<${partial.id}@mock.example>`,
            inReplyTo: null,
            attachments: [],
            ...partial,
            body,
            snippet: partial.snippet ?? toSnippet(isText ? body : body),
        })
    }

    INBOX_SPECS.forEach((spec, index) => {
        const id = spec.id ?? 1010 + index
        const at = iso(spec.ago)
        const attachments: Attachment[] = []
        if (spec.attach) {
            attachments.push({
                id: id * 10 + 1,
                filename: '디자인-시스템-전환-현황-2026-12.pdf',
                mimeType: 'application/pdf',
                sizeBytes: 2_483_221,
                isInline: false,
                contentId: null,
                assetId: 501,
                assetFolderId: 'folder-mail',
            })
            attachments.push({
                id: id * 10 + 2,
                filename: 'screenshot-sidebar-reorder.png',
                mimeType: 'image/png',
                sizeBytes: 318_552,
                isInline: false,
                contentId: null,
            })
        }
        if (id === MESSAGE_IDS.rich) {
            attachments.push({
                id: id * 10 + 3,
                filename: 'chart.png',
                mimeType: 'image/png',
                sizeBytes: 48_120,
                isInline: true,
                contentId: 'chart-001@sharp',
            })
            attachments.push({
                id: id * 10 + 4,
                filename: '아주-긴-첨부-파일-이름이-카드-폭을-넘어가는지-확인하기-위한-파일명-최종-최종-v3.xlsx',
                mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                sizeBytes: 9_812_004,
                isInline: false,
                contentId: null,
            })
        }
        const isText = spec.body === TEXT_BODY
        push({
            id,
            accountId: 11,
            folderId: folderId(11, 'inbox'),
            subject: spec.subject,
            fromAddress: spec.from,
            toAddresses: [ME],
            ccAddresses: id === MESSAGE_IDS.rich ? [PEOPLE.junho, PEOPLE.woojin] : [],
            isRead: spec.read ?? true,
            isStarred: spec.starred ?? false,
            hasAttachments: attachments.some((attachment) => !attachment.isInline),
            sentAt: at,
            receivedAt: at,
            threadId: spec.thread ?? `t-${id}`,
            body: isText ? '' : (spec.body ?? simpleBody(spec.subject, spec.from)),
            snippet: isText ? TEXT_BODY.slice(0, 140).replace(/\s+/g, ' ') : undefined,
            attachments,
        })
        if (isText) {
            const message = messages[messages.length - 1]
            message.body = TEXT_BODY
        }
    })

    for (let index = 0; index < FILLER_COUNT; index += 1) {
        const olderIndex = index - DEFAULT_FILLER_COUNT
        const id = olderIndex < 0 ? 1040 + index : 100_000 + index
        const sender = FILLER_SENDERS[index % FILLER_SENDERS.length]
        const subject = `${FILLER_SUBJECTS[index % FILLER_SUBJECTS.length]}${index >= FILLER_SUBJECTS.length ? ` (${Math.floor(index / FILLER_SUBJECTS.length) + 1})` : ''}`
        const ago = 7 * DAY + Math.min(index, DEFAULT_FILLER_COUNT) ** 2 * 2 * DAY + Math.max(olderIndex, 0) * HOUR
        push({
            id,
            accountId: 11,
            folderId: folderId(11, 'inbox'),
            subject,
            fromAddress: sender,
            isRead: index % 4 !== 1,
            isStarred: index % 9 === 4,
            hasAttachments: index % 5 === 2,
            attachments:
                index % 5 === 2
                    ? [
                          {
                              id: id * 10 + 1,
                              filename: `report-${index}.pdf`,
                              mimeType: 'application/pdf',
                              sizeBytes: 120_000 + index * 1000,
                              isInline: false,
                              contentId: null,
                          },
                      ]
                    : [],
            snippet: olderIndex >= 0 && index % NO_SNIPPET_INTERVAL === 0 ? '' : undefined,
            sentAt: iso(ago),
            receivedAt: iso(ago),
            threadId: `t-${id}`,
        })
    }

    for (const spec of THREAD_SPECS) {
        const at = iso(spec.ago)
        push({
            id: spec.id,
            accountId: 11,
            folderId: folderId(11, spec.folder),
            subject: spec.id === 1101 ? '사이드바 순서 편집 리뷰 요청' : 'Re: 사이드바 순서 편집 리뷰 요청',
            fromAddress: spec.from,
            toAddresses: spec.to,
            isRead: spec.read,
            sentAt: at,
            receivedAt: at,
            threadId: 'thread-reorder',
            body: `<p>${spec.text}</p>`,
        })
    }

    const sentSubjects = ['Re: 주간 회의 자료', '견적 요청드립니다', 'Fwd: 디자인 토큰 v2', '휴가 일정 공유', 'Re: Invoice #INV-2026-1204']
    sentSubjects.forEach((subject, index) => {
        const at = iso((index + 1) * 2 * DAY)
        push({
            id: 1200 + index,
            accountId: 11,
            folderId: folderId(11, 'sent'),
            subject,
            fromAddress: ME,
            toAddresses: [FILLER_SENDERS[index]],
            sentAt: at,
            receivedAt: at,
            threadId: `t-${1200 + index}`,
        })
    })

    push({
        id: 1300,
        accountId: 11,
        folderId: folderId(11, 'drafts'),
        subject: '작성 중인 메일 — 분기 회고 초안',
        fromAddress: ME,
        toAddresses: [PEOPLE.minji],
        isDraft: true,
        sentAt: iso(HOUR),
        receivedAt: iso(HOUR),
        body: '<p>회고 초안입니다.</p>',
    })
    push({
        id: 1301,
        accountId: 11,
        folderId: folderId(11, 'drafts'),
        subject: null,
        fromAddress: ME,
        toAddresses: [],
        isDraft: true,
        sentAt: iso(3 * DAY),
        receivedAt: iso(3 * DAY),
        body: '',
    })

    push({
        id: 1310,
        accountId: 11,
        folderId: folderId(11, 'trash'),
        subject: '삭제된 광고 메일',
        fromAddress: PEOPLE.card,
        sentAt: iso(8 * DAY),
        receivedAt: iso(8 * DAY),
    })
    push({
        id: 1311,
        accountId: 11,
        folderId: folderId(11, 'trash'),
        subject: 'Old newsletter',
        fromAddress: PEOPLE.design,
        sentAt: iso(40 * DAY),
        receivedAt: iso(40 * DAY),
    })
    ;['[광고] 연말 특가 최대 90% 할인', 'You have won a prize!!!', '[광고] 무료 체험 안내', 'Verify your account now'].forEach((subject, index) =>
        push({
            id: 1320 + index,
            accountId: 11,
            folderId: folderId(11, 'spam'),
            subject,
            fromAddress: { name: 'Promo', address: `promo${index}@spam.example` },
            isRead: false,
            sentAt: iso((index + 1) * DAY),
            receivedAt: iso((index + 1) * DAY),
        }),
    )
    ;['2025 연말정산 자료', '여권 사본', '계약서 스캔본'].forEach((subject, index) =>
        push({
            id: 1330 + index,
            accountId: 11,
            folderId: folderId(11, 'archive'),
            subject,
            fromAddress: PEOPLE.seoyeon,
            sentAt: iso((index + 1) * 60 * DAY),
            receivedAt: iso((index + 1) * 60 * DAY),
            hasAttachments: true,
            attachments: [
                {
                    id: (1330 + index) * 10 + 1,
                    filename: `${subject}.pdf`,
                    mimeType: 'application/pdf',
                    sizeBytes: 500_000,
                    isInline: false,
                    contentId: null,
                },
            ],
        }),
    )
    ;['리디자인 킥오프', '컴포넌트 목록 확정', '토큰 이름 규칙', 'QA 체크리스트'].forEach((subject, index) =>
        push({
            id: 1340 + index,
            accountId: 11,
            folderId: folderId(11, 'custom', 0),
            subject,
            fromAddress: PEOPLE.minji,
            isRead: index > 1,
            sentAt: iso((index + 2) * 5 * DAY),
            receivedAt: iso((index + 2) * 5 * DAY),
        }),
    )
    ;['영수증: 클라우드 사용료 11월', 'Receipt from Example Store', '택시 영수증'].forEach((subject, index) =>
        push({
            id: 1350 + index,
            accountId: 11,
            folderId: folderId(11, 'custom', 1),
            subject,
            fromAddress: PEOPLE.pay,
            isRead: false,
            sentAt: iso((index + 1) * 10 * DAY),
            receivedAt: iso((index + 1) * 10 * DAY),
        }),
    )

    const naverSubjects = [
        '[Example Portal] 새로운 기기에서 로그인되었습니다',
        '카페 새 글 알림: 디자인 시스템 스터디',
        'Example Cloud 결제 예정 안내',
        '블로그 이웃 새 글 3건',
        '메일 용량이 90% 찼습니다',
        'Example Shop 배송 시작',
        '쇼핑 적립금 소멸 예정',
        '공지: 서비스 점검 안내',
    ]
    naverSubjects.forEach((subject, index) =>
        push({
            id: 2000 + index,
            accountId: 12,
            folderId: folderId(12, 'inbox'),
            subject,
            fromAddress: { name: 'Example Portal', address: 'no-reply@portal.example' },
            toAddresses: [{ name: '', address: 'me@naver.example' }],
            isRead: index > 2,
            sentAt: iso((index + 1) * 7 * HOUR),
            receivedAt: iso((index + 1) * 7 * HOUR),
            threadId: `n-${index}`,
        }),
    )
    push({
        id: 2100,
        accountId: 12,
        folderId: folderId(12, 'spam'),
        subject: '[광고] 대출 상담',
        fromAddress: { name: 'Ad', address: 'ad@spam.example' },
        isRead: false,
        sentAt: iso(DAY),
        receivedAt: iso(DAY),
    })

    const imapSubjects = [
        'Q4 roadmap sync',
        '사내 공지: 연말 휴무 일정',
        'Expense report approved',
        'Server maintenance window',
        '보안 교육 이수 안내',
        'Welcome to the team!',
    ]
    imapSubjects.forEach((subject, index) =>
        push({
            id: 3000 + index,
            accountId: 13,
            folderId: folderId(13, 'inbox'),
            subject,
            fromAddress: { name: index % 2 ? '인사팀' : 'IT Helpdesk', address: index % 2 ? 'hr@company.example' : 'it@company.example' },
            toAddresses: [{ name: '', address: 'me@very-long-company-domain-name.example' }],
            isRead: index !== 1,
            sentAt: iso((index + 1) * 2 * DAY),
            receivedAt: iso((index + 1) * 2 * DAY),
            threadId: `i-${index}`,
        }),
    )

    const aiSessions: AiSession[] = [
        {
            id: 'sess-1',
            provider: 'anthropic',
            modelId: 'mock-large',
            title: '이번 주 메일 요약',
            featureKey: 'mail',
            promptIds: null,
            lastMessageAt: iso(2 * HOUR),
            createdAt: iso(2 * HOUR),
            updatedAt: iso(2 * HOUR),
        },
        {
            id: 'sess-2',
            provider: 'codex',
            modelId: 'mock-code',
            title: null,
            featureKey: 'mail',
            promptIds: null,
            lastMessageAt: iso(DAY),
            createdAt: iso(DAY),
            updatedAt: iso(DAY),
        },
        {
            id: 'sess-3',
            provider: 'anthropic',
            modelId: 'mock-small',
            title: '아주 긴 대화 제목이 세션 목록 행에서 줄임표로 잘리는지 확인하기 위한 제목입니다 정말 길게',
            featureKey: 'mail',
            promptIds: null,
            lastMessageAt: iso(5 * DAY),
            createdAt: iso(5 * DAY),
            updatedAt: iso(5 * DAY),
        },
        {
            id: 'sess-4',
            provider: 'anthropic',
            modelId: 'mock-large',
            title: 'Invoice follow-up draft',
            featureKey: 'mail',
            promptIds: null,
            lastMessageAt: iso(40 * DAY),
            createdAt: iso(40 * DAY),
            updatedAt: iso(40 * DAY),
        },
    ]
    const aiMessages: AiMessage[] = [
        {
            id: 1,
            sessionId: 'sess-1',
            role: 'user',
            content: '이번 주 받은 메일을 요약해 줘',
            modelId: null,
            inputTokens: null,
            outputTokens: null,
            durationMs: null,
            createdAt: iso(2 * HOUR),
        },
        {
            id: 2,
            sessionId: 'sess-1',
            role: 'assistant',
            content: AI_REPLY,
            modelId: 'mock-large',
            inputTokens: 1200,
            outputTokens: 320,
            durationMs: 2400,
            createdAt: iso(2 * HOUR - MINUTE),
        },
    ]
    return { accounts, folders, messages, aiSessions, aiMessages, nextId: 9000, touchedAt: Date.now() }
}

const AI_REPLY = `선택한 메일 3건을 요약했습니다.

## 요약

| 항목 | 담당 | 마감 | 비고 |
| --- | --- | --- | --- |
| 디자인 토큰 정리 | 김민지 | 12/20 | 완료 |
| 사이드바 순서 편집 | 홍길동 | 12/18 | 리뷰 중 |
| 아주 긴 셀 내용이 들어가서 표가 패널 폭을 넘어 가로로 스크롤되는지 확인하기 위한 열 | QA | 미정 | 확인 필요 |

\`\`\`ts
const reorderAccounts = async (accountIds: number[]) => apiFetch('/mail/accounts/order', { method: 'PUT', body: JSON.stringify({ accountIds }) })
\`\`\`

- 첫째 항목
- 둘째 항목 **강조** 와 \`inline code\`

> 인용 블록도 확인합니다.`

const scopes = new Map<string, State>()
const getState = (scope: string) => {
    let state = scopes.get(scope)
    if (!state) {
        state = createSeed()
        scopes.set(scope, state)
        if (scopes.size > MAX_SCOPES) {
            const oldest = [...scopes.entries()].sort((a, b) => a[1].touchedAt - b[1].touchedAt)[0]
            if (oldest) scopes.delete(oldest[0])
        }
    }
    state.touchedAt = Date.now()
    return state
}

type LogEntry = {
    at: string
    scope: string
    method: string
    path: string
    search: string
    origin: string | null
    session: string | null
    body: unknown
    status?: number
}
let requestLog: LogEntry[] = []

const readCookies = (request: Request) =>
    Object.fromEntries(
        (request.headers.get('cookie') ?? '')
            .split(';')
            .map((pair) => pair.trim())
            .filter(Boolean)
            .map((pair) => {
                const index = pair.indexOf('=')
                return index === -1 ? [pair, ''] : [pair.slice(0, index), decodeURIComponent(pair.slice(index + 1))]
            }),
    ) as Record<string, string | undefined>

const corsHeaders = (request: Request): Record<string, string> => {
    const origin = request.headers.get('origin')
    if (!origin) return {}
    return {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': request.headers.get('access-control-request-headers') ?? 'Content-Type',
        'Vary': 'Origin',
    }
}

const sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
})
const crc32 = (buffer: Buffer) => {
    let c = 0xffffffff
    for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
}
const pngChunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const typed = Buffer.concat([Buffer.from(type, 'ascii'), data])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(typed))
    return Buffer.concat([length, typed, crc])
}
const makePng = (width: number, height: number, from: number[], to: number[]) => {
    const stride = width * 3 + 1
    const raw = Buffer.alloc(stride * height)
    for (let y = 0; y < height; y += 1) {
        raw[y * stride] = 0
        for (let x = 0; x < width; x += 1) {
            const t = (x + y) / (width + height)
            const stripe = Math.floor(x / 40) % 2 === 0 ? 1 : 0.85
            const offset = y * stride + 1 + x * 3
            for (let channel = 0; channel < 3; channel += 1)
                raw[offset + channel] = Math.round((from[channel] + (to[channel] - from[channel]) * t) * stripe)
        }
    }
    const header = Buffer.alloc(13)
    header.writeUInt32BE(width, 0)
    header.writeUInt32BE(height, 4)
    header[8] = 8
    header[9] = 2
    return Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        pngChunk('IHDR', header),
        pngChunk('IDAT', deflateSync(raw)),
        pngChunk('IEND', Buffer.alloc(0)),
    ])
}
const CHART_PNG = makePng(480, 220, [91, 122, 153], [217, 164, 65])
const SHOT_PNG = makePng(800, 500, [143, 179, 154], [40, 40, 40])
const MINI_PDF = Buffer.from(
    '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n',
)

const summaryOf = (message: Message) => {
    const { body, attachments, ...rest } = message
    return {
        ...rest,
        remoteMessageId: `r-${message.id}`,
        referencesHeader: null,
        uid: message.id,
        createdAt: message.receivedAt,
        updatedAt: message.receivedAt,
    }
}
const detailOf = (message: Message) => {
    const isHtml = message.body.trim().startsWith('<')
    return {
        ...summaryOf(message),
        bodyHtml: isHtml && message.body ? message.body : null,
        bodyText: isHtml ? toSnippet(message.body) || null : message.body || null,
        attachments: message.attachments.map((attachment) => ({
            ...attachment,
            remoteAttachmentId: `ra-${attachment.id}`,
            r2Key: null,
            createdAt: message.receivedAt,
        })),
    }
}
const folderOut = (state: State, folder: Folder) => {
    const inFolder = state.messages.filter((message) => message.folderId === folder.id)
    const { extraUnread, extraCount, ...rest } = folder
    return {
        ...rest,
        messageCount: inFolder.length + extraCount,
        unreadCount: inFolder.filter((message) => !message.isRead).length + extraUnread,
        remoteFolderId: `rf-${folder.id}`,
        uidValidity: null,
        syncCursor: null,
        createdAt: iso(100 * DAY),
        updatedAt: iso(HOUR),
    }
}
const byDateDesc = (a: Message, b: Message) => new Date(b.receivedAt ?? b.sentAt ?? 0).getTime() - new Date(a.receivedAt ?? a.sentAt ?? 0).getTime()

const ROUTE_NAMES: [RegExp, string, string?][] = [
    [/^\/api\/auth\/get-session$/, 'session'],
    [/^\/api\/auth\/list-accounts$/, 'list-accounts'],
    [/^\/api\/mail\/accounts\/order$/, 'order'],
    [/^\/api\/mail\/accounts/, 'accounts'],
    [/^\/api\/mail\/folders/, 'folders'],
    [/^\/api\/mail\/messages\/search$/, 'search'],
    [/^\/api\/mail\/messages\/senders$/, 'senders'],
    [/^\/api\/mail\/messages\/thread$/, 'thread'],
    [/^\/api\/mail\/messages\/send$/, 'send'],
    [/^\/api\/mail\/messages\/\d+\/attachments\/\d+$/, 'attachment'],
    [/^\/api\/mail\/messages\/\d+\/(reply|forward)$/, 'send'],
    [/^\/api\/mail\/messages\/\d+$/, 'message'],
    [/^\/api\/mail\/messages$/, 'messages'],
    [/^\/api\/mail\/messages\//, 'message-write'],
    [/^\/api\/mail\/drafts/, 'drafts'],
    [/^\/api\/mail\/sync\/status$/, 'sync-status'],
    [/^\/api\/mail\/sync/, 'sync'],
    [/^\/api\/mail\/uploads/, 'uploads'],
    [/^\/api\/ai\/providers$/, 'ai-providers'],
    [/^\/api\/ai\/[a-z]+\/models/, 'ai-models'],
    [/^\/api\/ai\/sessions\/[^/]+\/messages\/stream$/, 'ai-stream'],
    [/^\/api\/ai\/sessions\/[^/]+\/messages$/, 'ai-messages'],
    [/^\/api\/ai\/sessions/, 'ai-sessions'],
]
const routeNameOf = (path: string) => ROUTE_NAMES.find(([pattern]) => pattern.test(path))?.[1] ?? 'other'

const parseList = (value: string | undefined) =>
    (value ?? '')
        .split(/[,|]/)
        .map((item) => item.trim())
        .filter(Boolean)

const GMAIL_SCOPES = ['https://www.googleapis.com/auth/gmail.modify', 'https://www.googleapis.com/auth/gmail.send']
const AI_PROVIDERS = [
    {
        id: 1,
        provider: 'anthropic',
        authType: 'api_key',
        status: 'active',
        statusDetail: null,
        displayName: 'Anthropic',
        lastUsedAt: iso(HOUR),
        lastRefreshedAt: iso(DAY),
        modelsFetchedAt: iso(DAY),
        createdAt: iso(90 * DAY),
        updatedAt: iso(HOUR),
    },
    {
        id: 2,
        provider: 'codex',
        authType: 'oauth',
        status: 'active',
        statusDetail: null,
        displayName: 'Codex (ChatGPT 계정)',
        lastUsedAt: iso(DAY),
        lastRefreshedAt: iso(DAY),
        modelsFetchedAt: iso(DAY),
        createdAt: iso(60 * DAY),
        updatedAt: iso(DAY),
    },
]
const AI_MODELS: Record<string, { modelId: string; displayName: string }[]> = {
    anthropic: [
        { modelId: 'mock-large', displayName: 'Mock Large' },
        { modelId: 'mock-small', displayName: 'Mock Small' },
        { modelId: 'mock-long-name', displayName: 'Mock Extended Context Model With A Very Long Display Name (preview)' },
    ],
    codex: [
        { modelId: 'mock-code', displayName: 'Mock Code' },
        { modelId: 'mock-code-mini', displayName: 'Mock Code Mini' },
    ],
    ollama: [],
}

const server = Bun.serve({
    port: PORT,
    hostname: 'localhost',
    idleTimeout: 255,
    fetch: async (request) => {
        const url = new URL(request.url)
        const path = url.pathname
        const method = request.method
        if (method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(request) })

        const cookies = readCookies(request)
        const scope = cookies.mock_scope ?? 'default'
        const session = cookies[SESSION_COOKIE_NAME] ?? null
        const failTargets = parseList(cookies.mock_fail)
        const emptyTargets = parseList(cookies.mock_empty)
        const delayTargets = parseList(cookies.mock_delay_on)
        const delay = Number(cookies.mock_delay ?? 0)
        const name = routeNameOf(path)
        const contentType = request.headers.get('content-type') ?? ''

        let body: unknown = null
        let form: FormData | null = null
        if (method !== 'GET' && method !== 'HEAD') {
            if (contentType.includes('multipart/form-data')) {
                form = await request.formData()
                body = Object.fromEntries(
                    [...form.entries()].map(([key, value]) => [key, typeof value === 'string' ? value : `<file ${value.name} ${value.size}b>`]),
                )
            } else {
                const text = await request.text()
                try {
                    body = text ? JSON.parse(text) : null
                } catch {
                    body = text.slice(0, 500)
                }
            }
        }

        const entry: LogEntry = {
            at: new Date().toISOString(),
            scope,
            method,
            path,
            search: url.search,
            origin: request.headers.get('origin'),
            session,
            body,
        }
        if (!path.startsWith('/__mock/')) {
            requestLog.push(entry)
            if (requestLog.length > MAX_LOG) requestLog = requestLog.slice(-MAX_LOG)
        }

        const respond = (payload: unknown, status = 200, extra: Record<string, string> = {}) => {
            entry.status = status
            return new Response(JSON.stringify(payload), {
                status,
                headers: { 'Content-Type': 'application/json', ...corsHeaders(request), ...extra },
            })
        }
        const ok = (data: unknown) => respond({ success: true, data })
        const paginated = (items: unknown[], page: number, limit: number) =>
            respond({
                success: true,
                data: items.slice((page - 1) * limit, page * limit),
                pagination: { page, limit, total: items.length, totalPages: Math.ceil(items.length / limit) },
            })
        const error = (status: number, code: string, message: string) => respond({ success: false, error: { code, message } }, status)
        const binary = (data: Buffer, type: string, filename: string) => {
            entry.status = 200
            return new Response(data, {
                headers: {
                    'Content-Type': type,
                    'Content-Length': String(data.length),
                    'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
                    ...corsHeaders(request),
                },
            })
        }

        if (path === '/__mock/requests') {
            if (method === 'DELETE') {
                requestLog = []
                return respond({ cleared: true })
            }
            const filtered = requestLog.filter(
                (item) =>
                    (!url.searchParams.get('path') || item.path.includes(url.searchParams.get('path') ?? '')) &&
                    (!url.searchParams.get('method') || item.method === url.searchParams.get('method')?.toUpperCase()) &&
                    (!url.searchParams.get('scope') || item.scope === url.searchParams.get('scope')),
            )
            return respond({ total: filtered.length, requests: filtered.slice(-Number(url.searchParams.get('limit') ?? 200)) })
        }
        if (path === '/__mock/reset' && method === 'POST') {
            const target = url.searchParams.get('scope')
            if (target) scopes.delete(target)
            else scopes.clear()
            return respond({ reset: target ?? 'all' })
        }
        if (path === '/__mock/state') {
            const state = getState(url.searchParams.get('scope') ?? scope)
            return respond({
                accounts: state.accounts.map((account) => account.id),
                messages: state.messages.length,
                aiSessions: state.aiSessions.length,
            })
        }
        if (path === '/__mock/health') return respond({ ok: true, port: PORT, scopes: scopes.size, log: requestLog.length })

        if (delay > 0 && name !== 'session' && (delayTargets.length === 0 || delayTargets.includes(name))) await sleep(delay)
        if (delay > 0 && name === 'session' && delayTargets.includes('session')) await sleep(delay)
        if (failTargets.includes(name) && name !== 'ai-stream') return error(500, 'MOCK_FAIL', `mock failure: ${name}`)

        if (path === '/api/auth/get-session') {
            if (session !== 'user' && session !== 'expired') return respond(null)
            return respond({
                session: {
                    id: 'mock-session',
                    userId: 'mock-user',
                    token: 'mock-token',
                    expiresAt: iso(-DAY),
                    createdAt: iso(DAY),
                    updatedAt: iso(HOUR),
                    ipAddress: '127.0.0.1',
                    userAgent: 'mock',
                },
                user: {
                    id: 'mock-user',
                    name: '홍길동',
                    email: 'me@gmail.example',
                    emailVerified: true,
                    image: null,
                    role: 'user',
                    createdAt: iso(400 * DAY),
                    updatedAt: iso(DAY),
                },
            })
        }
        if (path === '/api/auth/sign-out') return respond({ success: true }, 200, { 'Set-Cookie': `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0` })
        if (path === '/api/auth/list-accounts') {
            return respond([
                { id: 'ba-github', providerId: 'github', accountId: '1001', createdAt: iso(400 * DAY), updatedAt: iso(DAY), scopes: [] },
                ...(cookies.mock_google === 'none'
                    ? []
                    : [
                          {
                              id: 'ba-google',
                              providerId: 'google',
                              accountId: '2002',
                              createdAt: iso(300 * DAY),
                              updatedAt: iso(DAY),
                              scopes: cookies.mock_google === 'limited' ? ['openid', 'email'] : GMAIL_SCOPES,
                          },
                      ]),
            ])
        }
        if (path === '/api/auth/link-social') {
            const { callbackURL, errorCallbackURL } = body as { callbackURL: string; errorCallbackURL: string }
            const { mock_link_error: linkError } = cookies
            const target = new URL(linkError ? errorCallbackURL : callbackURL)
            if (linkError) target.searchParams.set('error', linkError)
            return respond({ url: target.href, redirect: true })
        }
        if (path.startsWith('/api/auth/')) return respond({ url: '', redirect: false })

        if (path.startsWith('/api/')) {
            if (session !== 'user') return error(401, 'UNAUTHORIZED', 'Unauthorized')
        }
        const state = getState(scope)
        const accounts = cookies.mock_accounts === '0' || emptyTargets.includes('accounts') ? [] : state.accounts
        const findAccount = (id: number) => accounts.find((account) => account.id === id)
        const visibleMessages = state.messages.filter((message) => accounts.some((account) => account.id === message.accountId))

        if (path === '/api/mail/accounts' && method === 'GET') return ok(accounts.map((account) => ({ ...account })))
        if (path === '/api/mail/accounts' && method === 'POST') {
            const input = body as { provider: Account['provider']; email: string; displayName?: string }
            const id = state.nextId++
            state.accounts.push({
                id,
                provider: input.provider,
                email: input.email,
                displayName: input.displayName ?? null,
                signature: null,
                isActive: true,
                savesAttachments: false,
                lastSyncAt: iso(0),
                lastSyncStatus: 'success',
                createdAt: iso(0),
                updatedAt: iso(0),
            })
            return ok({ id })
        }
        if (path === '/api/mail/accounts/order' && method === 'PUT') {
            const input = body as { accountIds?: unknown }
            const ids = Array.isArray(input?.accountIds) ? input.accountIds : null
            if (
                !ids ||
                ids.length === 0 ||
                ids.length > 10 ||
                new Set(ids).size !== ids.length ||
                ids.some((id) => !Number.isInteger(id) || (id as number) <= 0)
            ) {
                entry.status = 400
                return new Response(
                    JSON.stringify({ success: false, error: [{ code: 'invalid', message: 'accountIds invalid', path: ['accountIds'] }] }),
                    {
                        status: 400,
                        headers: { 'Content-Type': 'application/json', ...corsHeaders(request) },
                    },
                )
            }
            const owned = new Set(state.accounts.map((account) => account.id))
            if (ids.length !== owned.size || ids.some((id) => !owned.has(id as number)))
                return error(404, 'MAIL_ACCOUNT_NOT_FOUND', '메일 계정을 찾을 수 없습니다')
            state.accounts = (ids as number[]).map((id) => state.accounts.find((account) => account.id === id) as Account)
            return ok({ updated: true })
        }
        const accountMatch = path.match(/^\/api\/mail\/accounts\/(\d+)(\/test)?$/)
        if (accountMatch) {
            const account = state.accounts.find((item) => item.id === Number(accountMatch[1]))
            if (!account) return error(404, 'MAIL_ACCOUNT_NOT_FOUND', '메일 계정을 찾을 수 없습니다')
            if (accountMatch[2]) return ok({ success: true })
            if (method === 'PATCH') {
                Object.assign(account, body as Partial<Account>, { updatedAt: iso(0) })
                return ok({ updated: true })
            }
            if (method === 'DELETE') {
                state.accounts = state.accounts.filter((item) => item.id !== account.id)
                return ok({ deleted: true })
            }
            return ok(account)
        }

        if (path === '/api/mail/folders') {
            const accountId = Number(url.searchParams.get('accountId'))
            if (!findAccount(accountId)) return error(404, 'MAIL_ACCOUNT_NOT_FOUND', '메일 계정을 찾을 수 없습니다')
            if (emptyTargets.includes('folders')) return ok([])
            return ok(state.folders.filter((folder) => folder.accountId === accountId).map((folder) => folderOut(state, folder)))
        }

        if (path === '/api/mail/messages' && method === 'GET') {
            const page = Number(url.searchParams.get('page') ?? 1)
            const limit = Number(url.searchParams.get('limit') ?? 20)
            if (emptyTargets.includes('messages')) return paginated([], page, limit)
            const accountId = url.searchParams.get('accountId')
            const folderId = url.searchParams.get('folderId')
            const isRead = url.searchParams.get('isRead')
            const isStarred = url.searchParams.get('isStarred')
            const items = visibleMessages
                .filter((message) => !accountId || message.accountId === Number(accountId))
                .filter((message) => !folderId || message.folderId === Number(folderId))
                .filter((message) => isRead === null || message.isRead === (isRead === 'true'))
                .filter((message) => isStarred === null || message.isStarred === (isStarred === 'true'))
                .sort(byDateDesc)
                .map(summaryOf)
            return paginated(items, page, limit)
        }
        if (path === '/api/mail/messages/search') {
            const page = Number(url.searchParams.get('page') ?? 1)
            const limit = Number(url.searchParams.get('limit') ?? 20)
            if (emptyTargets.includes('search')) return paginated([], page, limit)
            const q = (url.searchParams.get('q') ?? '').toLowerCase()
            const params = url.searchParams
            const spamIds = new Set(state.folders.filter((folder) => folder.type === 'spam' || folder.type === 'trash').map((folder) => folder.id))
            const includes = (address: EmailAddress | null, needle: string) =>
                !!address && `${address.name} ${address.address}`.toLowerCase().includes(needle.toLowerCase())
            const items = visibleMessages
                .filter((message) => !params.get('accountId') || message.accountId === Number(params.get('accountId')))
                .filter((message) => params.get('excludeJunk') === 'false' || !spamIds.has(message.folderId))
                .filter(
                    (message) =>
                        !q ||
                        q
                            .split(/\s+/)
                            .every((word) =>
                                `${message.subject ?? ''} ${message.snippet ?? ''} ${message.fromAddress?.name ?? ''} ${message.fromAddress?.address ?? ''}`
                                    .toLowerCase()
                                    .includes(word),
                            ),
                )
                .filter((message) => !params.get('fromAddress') || includes(message.fromAddress, params.get('fromAddress') ?? ''))
                .filter(
                    (message) => !params.get('toAddress') || message.toAddresses.some((address) => includes(address, params.get('toAddress') ?? '')),
                )
                .filter((message) => params.get('hasAttachment') === null || message.hasAttachments === (params.get('hasAttachment') === 'true'))
                .filter((message) => params.get('isRead') === null || message.isRead === (params.get('isRead') === 'true'))
                .filter((message) => params.get('isStarred') === null || message.isStarred === (params.get('isStarred') === 'true'))
                .filter((message) => !params.get('dateFrom') || new Date(message.receivedAt ?? 0) >= new Date(params.get('dateFrom') ?? 0))
                .filter((message) => !params.get('dateTo') || new Date(message.receivedAt ?? 0) <= new Date(params.get('dateTo') ?? 0))
                .sort(byDateDesc)
                .map(summaryOf)
            return paginated(items, page, limit)
        }
        if (path === '/api/mail/messages/senders') {
            if (emptyTargets.includes('senders')) return ok([])
            const seen = new Map<string, EmailAddress>()
            for (const message of visibleMessages) if (message.fromAddress) seen.set(message.fromAddress.address, message.fromAddress)
            return ok([...seen.values()].map(({ address, name }) => ({ address, name })))
        }
        if (path === '/api/mail/messages/thread') {
            if (emptyTargets.includes('thread')) return ok([])
            const accountId = Number(url.searchParams.get('accountId'))
            if (!findAccount(accountId)) return error(404, 'MAIL_ACCOUNT_NOT_FOUND', '메일 계정을 찾을 수 없습니다')
            const threadId = url.searchParams.get('threadId')
            const items = visibleMessages
                .filter((message) => message.accountId === accountId && message.threadId === threadId)
                .sort((a, b) => new Date(a.sentAt ?? 0).getTime() - new Date(b.sentAt ?? 0).getTime())
                .map(summaryOf)
            return ok(items)
        }
        const attachmentMatch = path.match(/^\/api\/mail\/messages\/(\d+)\/attachments\/(\d+)$/)
        if (attachmentMatch) {
            const message = visibleMessages.find((item) => item.id === Number(attachmentMatch[1]))
            const attachment = message?.attachments.find((item) => item.id === Number(attachmentMatch[2]))
            if (!attachment) return error(404, 'MAIL_ATTACHMENT_NOT_FOUND', '첨부 파일을 찾을 수 없습니다')
            if (attachment.mimeType?.startsWith('image/'))
                return binary(attachment.isInline ? CHART_PNG : SHOT_PNG, 'image/png', attachment.filename ?? 'image.png')
            if (attachment.mimeType === 'application/pdf') return binary(MINI_PDF, 'application/pdf', attachment.filename ?? 'file.pdf')
            return binary(Buffer.from('mock attachment'), 'application/octet-stream', attachment.filename ?? 'file.bin')
        }
        const messageMatch = path.match(/^\/api\/mail\/messages\/(\d+)$/)
        if (messageMatch && method === 'GET') {
            const message = visibleMessages.find((item) => item.id === Number(messageMatch[1]))
            if (!message) return error(404, 'MAIL_MESSAGE_NOT_FOUND', '메일을 찾을 수 없습니다')
            const detail = detailOf(message)
            if (url.searchParams.get('markRead') !== 'false') message.isRead = true
            return ok(detail)
        }
        const bulk = path.match(/^\/api\/mail\/messages\/(mark-read|mark-unread|star|unstar|move|delete)$/)
        if (bulk && method === 'POST') {
            const input = body as { messageIds: number[]; targetFolderId?: number }
            const targets = state.messages.filter((message) => input.messageIds?.includes(message.id))
            if (targets.length === 0) return error(404, 'MAIL_MESSAGE_NOT_FOUND', '메일을 찾을 수 없습니다')
            const action = bulk[1]
            for (const message of targets) {
                if (action === 'mark-read') message.isRead = true
                if (action === 'mark-unread') message.isRead = false
                if (action === 'star') message.isStarred = true
                if (action === 'unstar') message.isStarred = false
                if (action === 'move' && input.targetFolderId) message.folderId = input.targetFolderId
                if (action === 'delete') {
                    const trash = state.folders.find((folder) => folder.accountId === message.accountId && folder.type === 'trash')
                    if (trash && message.folderId !== trash.id) message.folderId = trash.id
                    else state.messages = state.messages.filter((item) => item.id !== message.id)
                }
            }
            return ok(action === 'delete' ? { deleted: true } : { updated: true })
        }
        if (path === '/api/mail/messages/mark-all-read' && method === 'POST') {
            const input = body as { accountId?: number; folderId?: number }
            let updated = 0
            for (const message of state.messages) {
                if (
                    (input.folderId && message.folderId === input.folderId) ||
                    (!input.folderId && input.accountId && message.accountId === input.accountId)
                ) {
                    if (!message.isRead) updated += 1
                    message.isRead = true
                }
            }
            for (const folder of state.folders)
                if ((input.folderId && folder.id === input.folderId) || (!input.folderId && folder.accountId === input.accountId))
                    folder.extraUnread = 0
            return ok({ updated })
        }
        if ((path === '/api/mail/messages/send' || /^\/api\/mail\/messages\/\d+\/(reply|forward)$/.test(path)) && method === 'POST') {
            await sleep(300)
            return ok({ messageId: `<sent-${state.nextId++}@mock.example>` })
        }

        if (path === '/api/mail/drafts' && method === 'POST') {
            const input = body as { accountId: number; to?: EmailAddress[]; subject?: string; bodyHtml?: string }
            const draftsFolder = state.folders.find((folder) => folder.accountId === input.accountId && folder.type === 'drafts')
            const id = state.nextId++
            const draft: Message = {
                id,
                accountId: input.accountId,
                folderId: draftsFolder?.id ?? 0,
                subject: input.subject ?? null,
                snippet: toSnippet(input.bodyHtml ?? ''),
                fromAddress: ME,
                toAddresses: input.to ?? [],
                ccAddresses: [],
                bccAddresses: [],
                isRead: true,
                isStarred: false,
                isDraft: true,
                hasAttachments: false,
                sentAt: iso(0),
                receivedAt: iso(0),
                threadId: null,
                messageIdHeader: null,
                inReplyTo: null,
                body: input.bodyHtml ?? '',
                attachments: [],
            }
            state.messages.push(draft)
            return ok({ ...detailOf(draft), references: null })
        }
        const draftMatch = path.match(/^\/api\/mail\/drafts\/(\d+)$/)
        if (draftMatch) {
            const draft = state.messages.find((message) => message.id === Number(draftMatch[1]) && message.isDraft)
            if (!draft) return error(404, 'MAIL_MESSAGE_NOT_FOUND', '메일을 찾을 수 없습니다')
            if (method === 'DELETE') {
                state.messages = state.messages.filter((message) => message.id !== draft.id)
                return ok({ deleted: true })
            }
            const input = body as { subject?: string; bodyHtml?: string; to?: EmailAddress[] }
            if (input.subject !== undefined) draft.subject = input.subject
            if (input.bodyHtml !== undefined) draft.body = input.bodyHtml
            if (input.to) draft.toAddresses = input.to
            return ok({ ...detailOf(draft), references: null })
        }

        if (path === '/api/mail/sync/status') {
            const account = findAccount(Number(url.searchParams.get('accountId')))
            if (!account) return error(404, 'MAIL_ACCOUNT_NOT_FOUND', '메일 계정을 찾을 수 없습니다')
            return ok({
                accountId: account.id,
                lastSyncAt: account.lastSyncAt,
                lastSyncStatus: account.lastSyncStatus === 'error' ? 'error' : 'success',
                historicalSync: null,
                latestLog: null,
            })
        }
        if (path === '/api/mail/sync' && method === 'POST') {
            await sleep(200)
            return ok({ added: 0, updated: 0, deleted: 0, durationMs: 180 })
        }
        if (path === '/api/mail/sync/historical' && method === 'POST') {
            await sleep(200)
            return ok({ synced: 0, totalEstimate: 0, syncedSoFar: 0, cursor: null, hasMore: false, folderId: 0, sessionId: 1 })
        }

        if (path === '/api/mail/uploads' && method === 'POST' && form) {
            const file = form.get('file')
            const id = state.nextId++
            const filename = file && typeof file !== 'string' ? file.name : 'upload.bin'
            return ok({
                id,
                url: `${url.origin}/__mock/uploads/${id}`,
                filename,
                mimeType: file && typeof file !== 'string' ? file.type : 'application/octet-stream',
                sizeBytes: file && typeof file !== 'string' ? file.size : 0,
                isInline: form.get('isInline') === 'true',
            })
        }
        if (path.startsWith('/api/mail/uploads/') && method === 'DELETE') return ok({ deleted: true })

        if (path === '/api/ai/providers') return ok(emptyTargets.includes('ai-providers') ? [] : AI_PROVIDERS)
        const modelMatch = path.match(/^\/api\/ai\/([a-z]+)\/models(\/refresh)?$/)
        if (modelMatch) {
            const models = AI_MODELS[modelMatch[1]]
            if (!models) return error(404, 'AI_PROVIDER_NOT_FOUND', 'AI 공급자를 찾을 수 없습니다')
            return ok(emptyTargets.includes('ai-models') ? [] : models)
        }
        if (path === '/api/ai/sessions' && method === 'GET') {
            const limit = Number(url.searchParams.get('limit') ?? 50)
            const items = emptyTargets.includes('ai-sessions')
                ? []
                : [...state.aiSessions].sort(
                      (a, b) => new Date(b.lastMessageAt ?? b.createdAt).getTime() - new Date(a.lastMessageAt ?? a.createdAt).getTime(),
                  )
            return paginated(items, 1, limit)
        }
        if (path === '/api/ai/sessions' && method === 'POST') {
            const input = body as { provider: AiSession['provider']; modelId: string; featureKey?: string; title?: string }
            const created: AiSession = {
                id: `sess-${state.nextId++}`,
                provider: input.provider,
                modelId: input.modelId,
                title: input.title ?? null,
                featureKey: input.featureKey ?? null,
                promptIds: null,
                lastMessageAt: null,
                createdAt: iso(0),
                updatedAt: iso(0),
            }
            state.aiSessions.push(created)
            return ok(created)
        }
        const sessionMessagesMatch = path.match(/^\/api\/ai\/sessions\/([^/]+)\/messages$/)
        if (sessionMessagesMatch && method === 'GET') {
            const page = Number(url.searchParams.get('page') ?? 1)
            const limit = Number(url.searchParams.get('limit') ?? 50)
            const items = emptyTargets.includes('ai-messages')
                ? []
                : state.aiMessages.filter((message) => message.sessionId === sessionMessagesMatch[1])
            return paginated(items, page, limit)
        }
        const streamMatch = path.match(/^\/api\/ai\/sessions\/([^/]+)\/messages\/stream$/)
        if (streamMatch && method === 'POST') {
            if (failTargets.includes('ai-stream')) return error(500, 'AI_COMPLETION_FAILED', 'mock failure: ai-stream')
            const sessionRow = state.aiSessions.find((item) => item.id === streamMatch[1])
            if (!sessionRow) return error(404, 'AI_SESSION_NOT_FOUND', '세션을 찾을 수 없습니다')
            const input = body as { content: string; modelId: string }
            const userMessage: AiMessage = {
                id: state.nextId++,
                sessionId: sessionRow.id,
                role: 'user',
                content: input.content,
                modelId: null,
                inputTokens: null,
                outputTokens: null,
                durationMs: null,
                createdAt: iso(0),
            }
            state.aiMessages.push(userMessage)
            const isMidFail = failTargets.includes('ai-stream-mid')
            const encoder = new TextEncoder()
            const chunks = AI_REPLY.match(/[\s\S]{1,24}/g) ?? []
            const stream = new ReadableStream({
                start: async (controller) => {
                    for (const [index, chunk] of chunks.entries()) {
                        controller.enqueue(encoder.encode(`event: delta\ndata: ${JSON.stringify({ text: chunk })}\n\n`))
                        await sleep(12)
                        if (isMidFail && index === Math.floor(chunks.length / 2)) {
                            controller.enqueue(
                                encoder.encode(
                                    `event: error\ndata: ${JSON.stringify({ code: 'AI_COMPLETION_FAILED', message: '모의 스트림 오류: 응답 도중 실패했습니다' })}\n\n`,
                                ),
                            )
                            controller.close()
                            return
                        }
                    }
                    const assistant: AiMessage = {
                        id: state.nextId++,
                        sessionId: sessionRow.id,
                        role: 'assistant',
                        content: AI_REPLY,
                        modelId: input.modelId,
                        inputTokens: 900,
                        outputTokens: 280,
                        durationMs: 1800,
                        createdAt: iso(0),
                    }
                    state.aiMessages.push(assistant)
                    sessionRow.lastMessageAt = iso(0)
                    controller.enqueue(
                        encoder.encode(
                            `event: done\ndata: ${JSON.stringify({ id: assistant.id, content: AI_REPLY, modelId: input.modelId, inputTokens: 900, outputTokens: 280, durationMs: 1800 })}\n\n`,
                        ),
                    )
                    controller.close()
                },
            })
            entry.status = 200
            return new Response(stream, {
                headers: {
                    'Content-Type': 'text/event-stream; charset=utf-8',
                    'Cache-Control': 'no-cache',
                    'Connection': 'keep-alive',
                    ...corsHeaders(request),
                },
            })
        }
        const sessionMatch = path.match(/^\/api\/ai\/sessions\/([^/]+)$/)
        if (sessionMatch) {
            const sessionRow = state.aiSessions.find((item) => item.id === sessionMatch[1])
            if (!sessionRow) return error(404, 'AI_SESSION_NOT_FOUND', '세션을 찾을 수 없습니다')
            if (method === 'DELETE') {
                state.aiSessions = state.aiSessions.filter((item) => item.id !== sessionRow.id)
                return ok({ deleted: true })
            }
            Object.assign(sessionRow, body as Partial<AiSession>, { updatedAt: iso(0) })
            return ok(sessionRow)
        }

        if (path.startsWith('/__mock/uploads/')) return binary(SHOT_PNG, 'image/png', 'upload.png')

        return error(404, 'NOT_FOUND', `mock route missing: ${method} ${path}`)
    },
})

console.log(`mock api (pid ${process.pid}, started ${new Date(NOW).toISOString()}, server ${server.url})`)

import { describe, it, expect } from 'bun:test'
import '@tests/support/mail/dom-purify'
import { installMailFrameLayout } from '@tests/support/mail/mail-frame'
import { htmlToText } from '@shared/mail/lib/html-to-text'

const PROCESSING_TIME_LIMIT_MS = 1_000

installMailFrameLayout()

describe('htmlToText 인용 제거', () => {
    it('Gmail gmail_quote 인용 블록을 제거하고 새 답장만 남긴다', () => {
        const html = [
            '<div dir="ltr">새 답장 내용입니다</div>',
            '<div class="gmail_quote">',
            '<div class="gmail_attr">2026년 7월 8일 (수) 홍길동 &lt;a@example.com&gt;님이 작성:</div>',
            '<blockquote class="gmail_quote">이전 대화 전체<blockquote>더 이전 대화</blockquote></blockquote>',
            '</div>',
        ].join('')
        const result = htmlToText(html)
        expect(result).toBe('새 답장 내용입니다')
        expect(result).not.toContain('이전 대화')
    })

    it('Apple Mail blockquote type="cite" 인용을 제거한다', () => {
        const html = '<div>본문만 남습니다</div><blockquote type="cite">인용된 이전 메일</blockquote>'
        expect(htmlToText(html)).toBe('본문만 남습니다')
    })

    it('plain text > 인용 라인과 한국어 인용 헤더 이후를 제거한다', () => {
        const html = [
            '<div>감사합니다</div>',
            '<div>2026년 6월 24일 홍길동 &lt;a@example.com&gt;님이 작성:</div>',
            '<div>&gt; 이전 내용</div>',
            '<div>&gt;&gt; 더 이전</div>',
        ].join('')
        expect(htmlToText(html)).toBe('감사합니다')
    })

    it('일본어 Gmail 인용 헤더(<email>: 로 끝남) 이후를 제거한다', () => {
        const html = [
            '<div>ご連絡ありがとうございます</div>',
            '<div>2026年6月24日(水) 12:32 山田太郎 &lt;a@example.com&gt;:</div>',
            '<div>&gt; 過去のメール</div>',
        ].join('')
        expect(htmlToText(html)).toBe('ご連絡ありがとうございます')
    })

    it('영어 On ... wrote: 인용 헤더 이후를 제거한다', () => {
        const html = [
            '<div>Thanks for your reply</div>',
            '<div>On Fri, Apr 10, 2026, 7:43 PM Alice &lt;a@example.com&gt; wrote:</div>',
            '<div>&gt; previous message</div>',
        ].join('')
        expect(htmlToText(html)).toBe('Thanks for your reply')
    })

    it('인용이 없는 일반 메일은 본문을 그대로 유지한다', () => {
        const html = '<div>단독 메일입니다.</div><p>인용 없음.</p>'
        expect(htmlToText(html)).toBe('단독 메일입니다.\n인용 없음.')
    })

    it('스레드가 깊어져도 중복 인용이 누적되지 않는다', () => {
        const deepReply = [
            '<div dir="ltr">최신 한 줄</div>',
            '<div class="gmail_quote">',
            '<blockquote class="gmail_quote">',
            '반복되는 긴 이전 대화 '.repeat(500),
            '</blockquote></div>',
        ].join('')
        expect(htmlToText(deepReply)).toBe('최신 한 줄')
    })
})

const HIDDEN_MARKUP = [
    ['주석', '<!-- SECRET > SECRET -->'],
    ['조건부 주석', '<!--[if mso]><p>SECRET</p><![endif]-->'],
    ['display none', '<div style="display:none">SECRET<p style="display:block">SECRET</p></div>'],
    ['display none !important', '<div style="display: none !important">SECRET</div>'],
    ['visibility hidden', '<div style="visibility:hidden">SECRET</div>'],
    ['글자 크기 0', '<div style="font-size:0">SECRET</div>'],
    ['글자 크기 1px', '<div style="font-size:1px">SECRET</div>'],
    ['불투명도 0', '<div style="opacity:0">SECRET<span style="opacity:1">SECRET</span></div>'],
    ['투명한 글자색', '<div style="color:transparent">SECRET</div>'],
    ['알파 0 글자색', '<div style="color:rgba(0, 0, 0, 0)">SECRET</div>'],
    ['겹쳐서 흐려진 불투명도', '<div style="opacity:.4"><div style="opacity:.4"><div style="opacity:.4">SECRET</div></div></div>'],
    ['CSS 변수로 숨긴 글자', '<div style="--n:none;display:var(--n)">SECRET</div>'],
    ['rem 으로 줄인 글자', '<div style="font-size:0.01rem">SECRET</div>'],
    ['content-visibility', '<div style="content-visibility:hidden">SECRET</div>'],
    ['clip-path', '<div style="clip-path:inset(100%)">SECRET</div>'],
    ['필터의 불투명도', '<div style="filter:opacity(0)">SECRET</div>'],
    ['접힌 details', '<details><summary>x</summary>SECRET<p>SECRET</p></details>'],
    ['style 요소의 클래스', '<p>x</p><style>.preheader { display: none }</style><div class="preheader">SECRET</div>'],
    ['특이도가 높은 규칙', '<p>x</p><style>#a.b { display: none } .b { display: block }</style><div id="a" class="b">SECRET</div>'],
    ['맞는 미디어 규칙', '<p>x</p><style>@media (min-width: 1px) { .m { display: none } }</style><div class="m">SECRET</div>'],
    ['그리지 않는 요소', '<video>SECRET</video><dialog>SECRET</dialog><div popover>SECRET</div><meter>SECRET</meter><progress>SECRET</progress>'],
    ['SVG 의 clipPath 와 mask', '<svg><clipPath><text>SECRET</text></clipPath><mask><text>SECRET</text></mask></svg>'],
    ['본문에 온 title', '<p>x</p><title>SECRET</title>'],
    ['스크롤에 연결된 애니메이션', '<div style="animation-name:show;animation-timeline:view()">SECRET</div>'],
    [
        '접힌 인용 단추를 보는 규칙',
        '<p>x</p><style>[data-quote-toggle] ~ .q { display: none }</style><blockquote>x</blockquote><p class="q">SECRET</p>',
    ],
    ['화면에서 접히는 Outlook 인용 머리말', '<div id="divRplyFwdMsg">SECRET</div>'],
    ['화면에서 접히는 Outlook 인용 자리', '<div id="appendonsend">SECRET</div>'],
]

const VISIBLE_MARKUP = [
    ['글자 크기 0 인 칸 안의 글자', '<table><tr><td style="font-size:0px"><div style="font-size:13px">VISIBLE</div></td></tr></table>'],
    ['visibility 를 되돌린 글자', '<div style="visibility:hidden"><span style="visibility:visible">VISIBLE</span></div>'],
    ['투명한 부모 안의 색 있는 글자', '<div style="color:transparent"><span style="color:#333">VISIBLE</span></div>'],
    ['노란 글자', '<div style="color:rgb(255, 255, 0)">VISIBLE</div>'],
    ['맞지 않는 미디어 규칙', '<p>x</p><style>@media (max-width: 1px) { .m { display: none } }</style><div class="m">VISIBLE</div>'],
    ['인라인이 이기는 규칙', '<p>x</p><style>.m { display: none }</style><div class="m" style="display:block">VISIBLE</div>'],
    ['CSS 변수로 정한 글자 크기', '<div style="--fs-0:16px;font-size:var(--fs-0)">VISIBLE</div>'],
    ['접힌 details 의 제목', '<details><summary>VISIBLE</summary>x</details>'],
    ['열린 details', '<details open><summary>x</summary>VISIBLE</details>'],
]

describe('htmlToText 보이지 않는 글자', () => {
    it.each(HIDDEN_MARKUP)('화면에 보이지 않는 글자를 뺀다: %s', (_, markup) => {
        const text = htmlToText(`<p>before</p>${markup}<p>after</p>`)
        expect(text).not.toContain('SECRET')
        expect(text.startsWith('before')).toBe(true)
        expect(text.endsWith('after')).toBe(true)
    })

    it.each(VISIBLE_MARKUP)('화면에 보이는 글자는 남긴다: %s', (_, markup) => {
        expect(htmlToText(markup)).toContain('VISIBLE')
    })

    it('본문을 그리던 임시 프레임을 남기지 않는다', () => {
        htmlToText('<p>x</p>')
        expect(document.querySelector('iframe')).toBeNull()
    })

    it('본문이 숨긴 글자뿐이면 빈 문자열이다', () => {
        expect(htmlToText('<div style="display:none">SECRET</div>')).toBe('')
    })
})

describe('htmlToText 와 화면의 차이', () => {
    it('본문 화면과 같은 테마 값으로 판단한다', () => {
        const root = document.documentElement
        root.style.setProperty('--sp-ring', 'none')
        try {
            expect(htmlToText('<p>before</p><div style="display:var(--sp-ring, block)">SECRET</div>')).toBe('before')
        } finally {
            root.style.removeProperty('--sp-ring')
        }
    })

    it('인용 단추는 자료에 넣지 않고 같은 표시를 흉내 낸 글은 남긴다', () => {
        expect(htmlToText('<p data-quote-toggle>mine</p><blockquote>quoted</blockquote>')).toBe('mine')
        expect(htmlToText('<blockquote>quoted</blockquote>', { keepQuotes: true })).toBe('quoted')
    })
})

describe('htmlToText 처리 시간', () => {
    it('탭을 멈추게 할 만큼 무거운 스타일이 있으면 그리지 않는다', () => {
        const elements = '<b>a</b>'.repeat(3_000)
        expect(htmlToText(`<p>x</p><style>.x~b{color:red}</style>${elements}`)).toStartWith('x')
        expect(htmlToText(`<p>x</p><style>${Array(1_000).fill('.x~b').join()}{color:red}</style>${elements}`)).toBe('')
        expect(htmlToText('<div style="column-count:2">'.repeat(12))).toBe('')
    })

    it.each([
        ['이어진 nbsp', `<p>a${'&nbsp;'.repeat(200_000)}b</p>`, 'a b'],
        ['답장 머리말을 닮은 긴 줄', `<p>2024-${'&lt;'.repeat(60_000)}</p>`, `2024-${'<'.repeat(60_000)}`],
    ])('길게 반복된 본문도 바로 읽는다: %s', (_, html, expected) => {
        const startedAt = performance.now()
        expect(htmlToText(html)).toBe(expected)
        expect(performance.now() - startedAt).toBeLessThan(PROCESSING_TIME_LIMIT_MS)
    })
})

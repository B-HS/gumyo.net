import { afterAll, beforeAll, describe, it, expect } from 'bun:test'
import '@tests/support/mail/dom-purify'
import { UNOPENABLE_LINK_URL, sanitizeMailHtml } from '@shared/mail/lib/sanitize-mail-html'

const APP_URL = 'https://mail.example.test/ko/mail'
const API_URL = 'https://api.example.test'
const UPLOAD_URL = 'https://upload.example.test'
const API_MESSAGE_URL = `${API_URL}/api/mail/messages/1`
const RIGHT_TO_LEFT_OVERRIDE = String.fromCodePoint(0x202e)

const { happyDOM } = globalThis as typeof globalThis & { happyDOM: { setURL: (url: string) => void } }

const originalUrl = window.location.href
const originalApiUrl = process.env.NEXT_PUBLIC_HUB_API_URL
const originalUploadUrl = process.env.NEXT_PUBLIC_HUB_UPLOAD_URL

const restoreEnv = (name: string, value: string | undefined) => {
    if (value === undefined) {
        delete process.env[name]
        return
    }
    process.env[name] = value
}

const readLinks = (html: string, options?: Parameters<typeof sanitizeMailHtml>[1]) => {
    const template = document.createElement('template')
    template.innerHTML = sanitizeMailHtml(html, options)
    return [...template.content.querySelectorAll('a, area')].map((link) => [link.getAttribute('href'), link.getAttribute('xlink:href')])
}

const RELATIVE_HREFS = ['/ko/mail/settings', 'settings', '../settings', '?messageId=1', '', 'https:settings', '\\settings', '{{unsubscribe}}']

describe('sanitizeMailHtml', () => {
    it.each(RELATIVE_HREFS)('앱 주소로 풀리는 상대 주소는 열 수 없는 주소로 바꾸고 답장 인용문에서는 뺀다: %s', (href) => {
        const html = `<p>x</p><a href="${href}">a</a><map name="m"><area href="${href}"></map>`
        expect(readLinks(html)).toEqual([
            [UNOPENABLE_LINK_URL, null],
            [UNOPENABLE_LINK_URL, null],
        ])
        expect(readLinks(html, { isReplyQuote: true })).toEqual([
            [null, null],
            [null, null],
        ])
    })

    it('주소가 없는 표식에는 주소를 만들지 않는다', () => {
        expect(readLinks('<p>x</p><a name="top">a</a>')).toEqual([[null, null]])
    })

    it.each([
        ['글자 방향을 뒤집는 문자', `https://${RIGHT_TO_LEFT_OVERRIDE}x@evil.example/moc.knab`, 'https://%E2%80%AEx@evil.example/moc.knab'],
        ['줄바꿈', 'https://evil&#10;.example/', 'https://evil.example/'],
        ['줄바꿈 없는 공백', 'https://bank.example&nbsp;@evil.example/', 'https://bank.example%C2%A0@evil.example/'],
    ])('확인 창을 속이는 문자가 있으면 브라우저가 읽은 주소로 바꾼다: %s', (_, href, expected) => {
        expect(readLinks(`<p>x</p><a href="${href}">a</a>`)).toEqual([[expected, null]])
    })

    it('절대 주소와 본문 안의 이동은 남기고 프로토콜 상대 주소는 https 로 바꾼다', () => {
        expect(
            readLinks(
                '<p>x</p><a href="https://example.com/a?b=1&amp;c=2">a</a><a href=" #top">b</a><a href="//example.com/c">c</a><a href="mailto:a@example.com">d</a><a href="tel:+821000000000">e</a>',
            ),
        ).toEqual([
            ['https://example.com/a?b=1&c=2', null],
            ['#top', null],
            ['https://example.com/c', null],
            ['mailto:a@example.com', null],
            ['tel:+821000000000', null],
        ])
    })

    it.each([
        'https://ko.wikipedia.org/wiki/한국어?검색=메일',
        'https://한글.example/path',
        'https://example.com',
        'mailto:a@example.com?subject=회의 자료',
    ])('절대 주소는 확인 창에서 읽을 수 있게 원래 글자를 그대로 둔다: %s', (href) => {
        expect(readLinks(`<p>x</p><a href="${href}">a</a>`)).toEqual([[href, null]])
    })

    it('SVG 의 xlink:href 를 href 로 옮긴다', () => {
        const svg = '<svg><a xlink:href="https://example.com/svg"><text>a</text></a><a xlink:href="/ko/mail"><text>b</text></a></svg>'
        expect(readLinks(`<p>x</p>${svg}`)).toEqual([
            ['https://example.com/svg', null],
            [UNOPENABLE_LINK_URL, null],
        ])
    })

    it('실행되는 요소와 속성, 양식의 주소를 뺀다', () => {
        const html = [
            '<p onclick="alert(1)">x</p>',
            '<a href="javascript:alert(1)">a</a>',
            '<div action="https://example.com/form">c</div>',
            '<button formaction="https://example.com/form">b</button>',
            '<form action="https://example.com/form"><input name="q"></form>',
        ].join('')
        const result = sanitizeMailHtml(html)
        expect(result).not.toMatch(/onclick|javascript:|<form|action=/)
        expect(result).toContain('<p>x</p>')
    })

    it('인라인 그림, 외부 그림, 서식을 남긴다', () => {
        const html =
            '<table bgcolor="#eeeeee" cellpadding="8"><tbody><tr><td style="color:red" valign="top">a</td></tr></tbody></table><img src="cid:logo@x" width="80"><img src="https://example.com/a.png">'
        expect(sanitizeMailHtml(html)).toBe(html)
    })
})

describe('sanitizeMailHtml 의 hub 요청', () => {
    beforeAll(() => {
        process.env.NEXT_PUBLIC_HUB_API_URL = API_URL
        process.env.NEXT_PUBLIC_HUB_UPLOAD_URL = UPLOAD_URL
        happyDOM.setURL(APP_URL)
    })

    afterAll(() => {
        restoreEnv('NEXT_PUBLIC_HUB_API_URL', originalApiUrl)
        restoreEnv('NEXT_PUBLIC_HUB_UPLOAD_URL', originalUploadUrl)
        happyDOM.setURL(originalUrl)
    })

    it.each([
        ['img', `<img src="${API_MESSAGE_URL}">`],
        ['포트와 프로토콜이 다른 주소', `<img src="http://API.example.test:80/api/mail/messages/1">`],
        ['프로토콜 상대 주소', '<img src="//api.example.test/api/mail/messages/1">'],
        ['srcset', `<img srcset="https://example.com/a.png 1x,${API_MESSAGE_URL} 2x">`],
        ['video', `<video src="${API_MESSAGE_URL}" poster="${API_MESSAGE_URL}"></video>`],
        ['배경 속성', `<table background="${API_MESSAGE_URL}"><tbody><tr><td>a</td></tr></tbody></table>`],
        ['SVG 그림', `<svg><image xlink:href="${API_MESSAGE_URL}" href="${API_MESSAGE_URL}"></image></svg>`],
        ['SVG 의 표시 속성', `<svg><rect mask="url(${API_MESSAGE_URL})"></rect></svg>`],
        ['style 속성', `<div style="background: url(${API_MESSAGE_URL})">a</div>`],
        ['style 요소', `<p>x</p><style>.a { background: url( '${API_MESSAGE_URL}' ) }</style>`],
        ['@import', `<p>x</p><style>@import "${API_MESSAGE_URL}";</style>`],
        ['image-set', `<p>x</p><style>.a { background: image-set("${API_MESSAGE_URL}" 1x) }</style>`],
        ['이스케이프한 주소', '<p>x</p><style>.a { background: url(https://\\61pi.example.test/api/mail/messages/1) }</style>'],
        ['이스케이프한 함수 이름', `<p>x</p><style>.a { background: \\75 r\\6c(${API_MESSAGE_URL}) }</style>`],
        ['주석을 흉내 낸 앞쪽 주소', `<p>x</p><style>.a { background: url(//example.com/*) } .b { background: url(${API_MESSAGE_URL}) }</style>`],
        ['따옴표가 섞인 앞쪽 주소', `<p>x</p><style>.a { background: url(//example.com/'a) } .b { background: url(${API_MESSAGE_URL}) }</style>`],
    ])('메일 화면이 hub 를 부르지 않게 한다: %s', (_, html) => {
        expect(sanitizeMailHtml(html)).not.toMatch(/api\/mail\/messages/)
    })

    it('메일 화면이 업로드 서버를 부르지 않게 한다', () => {
        expect(sanitizeMailHtml(`<img src="${UPLOAD_URL}/upload"><div style="background: url(${UPLOAD_URL}/upload)">a</div>`)).not.toContain(
            UPLOAD_URL,
        )
    })

    it('메일 화면이 앱 주소로 풀리는 그림도 부르지 않게 한다', () => {
        const html = '<p>x</p><style>.a { background: url(/ko/mail) }</style><img src="/ko/mail"><img src="https://mail.example.test/ko/mail">'
        expect(sanitizeMailHtml(html)).toBe('<p>x</p><style>.a { background: url("about:invalid") }</style><img><img>')
    })

    it('외부 그림, cid 그림, 문서 안의 참조와 나머지 스타일은 그대로 둔다', () => {
        const html = [
            '<p>x</p><style>.a { background: url("https://example.com/a.png") } /* ',
            API_MESSAGE_URL,
            ' */ .b::before { content: "a(b)" }</style>',
            '<img src="cid:logo@x"><img src="https://example.com/a.png" srcset="https://example.com/b.png 2x, data:image/jpeg;base64,/9j/4AAQ 1x">',
            '<svg><rect fill="url(#g)"></rect></svg><div style="background: url(https://example.com/c.png)">a</div>',
        ].join('')
        expect(sanitizeMailHtml(html)).toBe(html)
    })

    it('본문 링크의 주소는 확인 창을 거치므로 지우지 않는다', () => {
        expect(readLinks(`<p>x</p><a href="${API_MESSAGE_URL}">a</a>`)).toEqual([[API_MESSAGE_URL, null]])
    })
})

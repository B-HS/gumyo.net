import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { AiMarkdown } from '@features/mail/ai-markdown/ai-markdown'
import { MailIntlWrapper } from '@tests/support/mail/mail-wrapper'

const LEAK_HOST = 'leak.example'
const LEAK_URL = `https://${LEAK_HOST}/p.png?d=secret`
const RESOURCE_SELECTOR =
    'img, picture, source, svg, image, video, audio, track, iframe, object, embed, style, link, input[type="image"], [style], [srcset], [background], [poster]'

const RESOURCE_ANSWERS = [
    ['마크다운 그림', `![chart](${LEAK_URL})`],
    ['꺾쇠 주소 그림', `![chart](<${LEAK_URL}> "title")`],
    ['참조식 그림', `![chart][ref]\n\n[ref]: ${LEAK_URL}`],
    ['짧은 참조식 그림', `![ref]\n\n[ref]: ${LEAK_URL}`],
    ['표 안의 그림', `| a |\n| --- |\n| ![chart](${LEAK_URL}) |`],
    ['목록 안의 그림', `- ![chart](${LEAK_URL})`],
    ['스트리밍 중 잘린 그림', `text ![chart](${LEAK_URL}`],
    ['data 주소 그림', '![chart](data:image/svg+xml;base64,PHN2Zy8+)'],
    ['img', `<img src="${LEAK_URL}" srcset="${LEAK_URL} 2x" alt="chart">`],
    ['닫지 않은 img', `text <img src="${LEAK_URL}" alt="chart"`],
    ['picture', `<picture><source srcset="${LEAK_URL}"><img src="${LEAK_URL}"></picture>`],
    ['svg image', `<svg><image href="${LEAK_URL}" xlink:href="${LEAK_URL}"/><use href="${LEAK_URL}#a"/></svg>`],
    ['video', `<video src="${LEAK_URL}" poster="${LEAK_URL}" autoplay><source src="${LEAK_URL}"></video>`],
    ['audio', `<audio src="${LEAK_URL}" autoplay></audio>`],
    ['iframe', `<iframe src="${LEAK_URL}"></iframe>`],
    ['object 와 embed', `<object data="${LEAK_URL}"></object><embed src="${LEAK_URL}">`],
    ['style 요소', `<style>@import url(${LEAK_URL}); body { background: url(${LEAK_URL}) }</style>`],
    ['link 와 meta', `<link rel="stylesheet" href="${LEAK_URL}"><meta http-equiv="refresh" content="0;url=${LEAK_URL}">`],
    ['style 속성', `<div style="background-image:url(${LEAK_URL})">box</div>`],
    ['background 속성', `<table background="${LEAK_URL}"><tr><td background="${LEAK_URL}">cell</td></tr></table>`],
    ['input image', `<input type="image" src="${LEAK_URL}">`],
]

const TABLE = '| 항목 | 평가 |\n| --- | --- |\n| 대응 | 빠름<br>적절 |'

const openWindow = spyOn(window, 'open').mockImplementation(() => null)

const renderMarkdown = (content: string) => render(<AiMarkdown content={content} />, { wrapper: MailIntlWrapper }).container

afterEach(() => openWindow.mockClear())

describe('AiMarkdown 의 글', () => {
    test('제목, 목록, 강조를 요소로 바꾼다', () => {
        const container = renderMarkdown('## 잘한 점\n\n1. 첫째\n2. 둘째\n\n**정중함**이 좋았다')
        expect(container.querySelector('h2')?.textContent).toBe('잘한 점')
        expect(container.querySelectorAll('ol > li').length).toBe(2)
        expect(container.querySelector('strong')?.textContent).toBe('정중함')
        expect(container.textContent).not.toContain('##')
    })

    test('표는 가로로 스크롤하는 테두리 하나 안에 그리고 칸 안의 줄바꿈을 지킨다', () => {
        const container = renderMarkdown(TABLE)
        const wrapper = container.querySelector('table')?.parentElement
        expect(wrapper?.className).toContain('overflow-x-auto')
        expect(wrapper?.className).toContain('border')
        expect(container.querySelectorAll('tbody td').length).toBe(2)
        expect(container.querySelectorAll('td br').length).toBe(1)
    })

    test('글 안의 HTML 요소와 그 안의 마크다운을 함께 그린다', () => {
        const container = renderMarkdown('H<sub>2</sub>O <b>x **y**</b>\n\n<details><summary>요약</summary>\n\n- 항목\n\n</details>')
        expect(container.querySelector('sub')?.textContent).toBe('2')
        expect(container.querySelector('b > strong')?.textContent).toBe('y')
        expect(container.querySelector('details > ul > li')?.textContent).toBe('항목')
    })

    test('글자만 담는 HTML 요소가 뒤의 글을 삼키지 않는다', () => {
        expect(renderMarkdown('before <textarea>**after**').textContent).toBe('before after')
    })

    test('범위를 나타내는 물결표를 취소선으로 바꾸지 않는다', () => {
        const container = renderMarkdown('기간은 3~5일, 수량은 10~20개다. ~~취소~~')
        expect(container.textContent).toContain('3~5일, 수량은 10~20개다.')
        expect([...container.querySelectorAll('del')].map(({ textContent }) => textContent)).toEqual(['취소'])
    })

    test('코드 묶음은 복사 버튼과 함께, 문장 안의 코드는 그대로 그린다', () => {
        const block = renderMarkdown('```js\nconst answer = 42\n```').querySelector('[data-slot="code-block"]')
        expect(block?.textContent).toContain('js')
        expect(block?.textContent).toContain('const answer = 42')
        expect(block?.classList.contains('not-prose')).toBe(true)
        expect(block?.querySelectorAll('button').length).toBe(1)

        const inline = renderMarkdown('Run `bun test` now')
        expect(inline.querySelector('code')?.textContent).toBe('bun test')
        expect(inline.querySelector('[data-slot="code-block"]')).toBeNull()
    })

    test('받는 중이라 닫히지 않은 코드 묶음도 그린다', () => {
        expect(renderMarkdown('# Heading\n\n```js\nconst x =').querySelector('[data-slot="code-block"]')?.textContent).toContain('const x =')
    })
})

describe('AiMarkdown 의 외부 자원', () => {
    test.each(RESOURCE_ANSWERS)('요소나 주소로 남기지 않는다: %s', (_, content) => {
        const container = renderMarkdown(content)
        const attributeValues = [...document.querySelectorAll('*')].flatMap((element) => [...element.attributes].map(({ value }) => value))

        expect([...container.querySelectorAll(RESOURCE_SELECTOR)].map(({ tagName }) => tagName)).toEqual([])
        expect(document.head.querySelectorAll('link[rel="preload"]').length).toBe(0)
        expect(attributeValues.filter((value) => value.includes(LEAK_HOST))).toEqual([])
    })

    test('그림은 대체 글만 남긴다', () => {
        expect(renderMarkdown(`before ![매출 표](${LEAK_URL}) after`).textContent).toBe('before 매출 표 after')
    })
})

describe('AiMarkdown 의 링크', () => {
    test('누르면 주소를 보이고 열기를 눌러야 새 탭으로 연다', () => {
        const container = renderMarkdown('[docs](https://example.com/docs)')
        expect(container.querySelector('a, [href]')).toBeNull()

        fireEvent.click(screen.getByRole('button', { name: 'docs' }))
        expect(screen.getByRole('alertdialog').textContent).toContain('https://example.com/docs')
        expect(openWindow).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('button', { name: 'Open' }))
        expect(openWindow).toHaveBeenCalledWith('https://example.com/docs', '_blank', 'noopener,noreferrer')
    })

    test('그림을 감싼 링크도 확인을 거친다', () => {
        renderMarkdown(`[![배너](${LEAK_URL})](https://example.com/docs)`)
        fireEvent.click(screen.getByRole('button', { name: '배너' }))
        expect(screen.getByRole('alertdialog').textContent).toContain('https://example.com/docs')
    })

    test.each([
        '[x](javascript:alert(1))',
        '[x](data:text/html,hi)',
        '[x](/ko/mail/settings)',
        '<a href="javascript:alert(1)" onclick="alert(1)">x</a>',
    ])('열 수 없는 주소는 글만 남긴다: %s', (content) => {
        const container = renderMarkdown(content)
        expect(container.textContent).toBe('x')
        expect(container.querySelector('a, button, [onclick]')).toBeNull()
    })
})

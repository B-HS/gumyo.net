import { describe, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { AiChatMessage } from '@features/ai-chat/ai-chat-message'

const MARKDOWN_LABELS = { checked: 'Done', unchecked: 'Not done' }

const renderAnswer = (content: string) =>
    render(<AiChatMessage message={{ id: 'answer', role: 'assistant', content }} roleLabel='AI' markdownLabels={MARKDOWN_LABELS} />)

describe('AiChatMessage', () => {
    test('답변의 제목, 목록, 표, 코드, 인용, 링크를 요소로 그린다', () => {
        const { container } = renderAnswer(
            [
                '## 제목',
                '',
                '- 항목 **굵게** 와 `코드`',
                '',
                '| 이름 | 시간 |',
                '| --- | --- |',
                '| 회의 | 10:00 |',
                '',
                '```ts',
                'const a = 1',
                '```',
                '',
                '> 인용문',
                '',
                '[링크](https://example.com)',
            ].join('\n'),
        )

        expect(container.querySelector('h2')?.textContent).toContain('제목')
        expect(container.querySelector('li strong')?.textContent).toBe('굵게')
        expect(container.querySelector('li code')?.textContent).toBe('코드')
        expect(container.querySelector('td')?.textContent).toBe('회의')
        expect(container.querySelector('[data-slot=code-block]')?.textContent).toContain('const a = 1')
        expect(container.querySelector('blockquote')?.textContent).toContain('인용문')
        expect(container.querySelector('a[href="https://example.com"]')?.getAttribute('rel')).toBe('noopener noreferrer')
        expect(container.textContent).not.toContain('##')
    })

    test('질문은 마크다운으로 풀지 않고 줄바꿈까지 그대로 두며 보낸 쪽을 먼저 읽는다', () => {
        const content = '## 제목 **굵게**\n  둘째 줄'
        const { container } = render(
            <AiChatMessage message={{ id: 'question', role: 'user', content }} roleLabel='나' markdownLabels={MARKDOWN_LABELS} />,
        )
        const bubble = container.querySelector('[data-role=user]')

        expect(container.querySelector('h2, strong')).toBeNull()
        expect(bubble?.querySelector('.sr-only')?.textContent).toBe('나')
        expect(bubble?.textContent).toBe('나' + content)
        expect(bubble?.className).toContain('whitespace-pre-wrap')
    })

    test('HTML 은 글자로만 나온다', () => {
        const { container } = renderAnswer(['<img src=x onerror=alert(1)>', '', '<script>alert(1)</script>'].join('\n'))

        expect(container.querySelector('img, script, [onerror]')).toBeNull()
        expect(container.textContent).toContain('<script>alert(1)</script>')
    })

    test('실행되는 주소는 링크가 되지 않는다', () => {
        const { container } = renderAnswer(
            [
                '[x](javascript:alert(1))',
                '',
                '[y](JaVaScRiPt:alert(1))',
                '',
                '[z](data:text/html;base64,PHNjcmlwdD4=)',
                '',
                '[w](vbscript:msgbox(1))',
            ].join('\n'),
        )

        expect(container.querySelector('[href]')).toBeNull()
    })

    test('그림 문법은 걷어 낸 뒤에 새로 생기는 것까지 지운다', () => {
        const { container } = renderAnswer(
            [
                '![데이터](https://evil.test/leak?d=secret)',
                '[![배지](https://evil.test/b.png)](https://example.com)',
                '![![](x)alt](https://evil.test/leak?d=secret)',
                '!![![](a)b](https://evil.test/x)',
                '![![![](a)b](c)d](https://evil.test/y)',
            ].join('\n\n'),
        )

        expect(container.querySelector('img, [src]')).toBeNull()
        expect(container.textContent).not.toContain('evil.test')
    })

    test('이어 받는 중이라 닫히지 않은 문법이 와도 그린다', () => {
        const partials = [
            '```ts\nconst a = 1',
            '```',
            '| 이름 | 시간 |\n| --- |',
            '| 이름 | 시간 |\n| --- | --- |\n| 회의 |',
            '[링크](https://exam',
            '**굵',
            '![a](https://evil.test/x',
            '> [!NOTE',
            '- [ ',
            '#',
        ]

        partials.forEach((content) => {
            expect(() => renderAnswer(content)).not.toThrow()
            cleanup()
        })
    })

    test('체크리스트를 넘긴 문구로 읽는다', () => {
        const { container } = renderAnswer('- [x] first\n- [ ] second')

        expect(Array.from(container.querySelectorAll('li'), ({ textContent }) => textContent)).toEqual(['Done: first', 'Not done: second'])
    })
})

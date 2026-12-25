import { expect, test } from 'bun:test'
import { createLlmsTxtResponse } from '@shared/lib/seo/create-llms-txt-response'

const HREF = 'https://example.test/1'

const readLines = async (response: Response) => (await response.text()).split('\n')

test('제목, 소개, 묶음을 빈 줄로 나눠 적는다', async () => {
    const response = createLlmsTxtResponse({
        title: '사이트',
        summary: '소개',
        details: '자세한 설명',
        sections: [
            { heading: '글', links: [{ label: '첫 글', href: HREF, description: '요약 (마크다운: https://example.test/1.md)' }] },
            {
                heading: '링크',
                links: [
                    { label: 'RSS', href: 'https://example.test/feed.xml' },
                    { label: '로그', href: 'https://example.test/log' },
                ],
            },
        ],
    })

    expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8')
    expect(await response.text()).toBe(
        [
            '# 사이트',
            '',
            '> 소개',
            '',
            '자세한 설명',
            '',
            '## 글',
            '',
            `- [첫 글](${HREF}): 요약 (마크다운: https://example.test/1.md)`,
            '',
            '## 링크',
            '',
            '- [RSS](https://example.test/feed.xml)',
            '- [로그](https://example.test/log)',
            '',
        ].join('\n'),
    )
})

test('링크 글자의 대괄호와 역슬래시를 이스케이프한다', async () => {
    const links = [
        { label: '[번역] 제목', href: HREF },
        { label: 'C:\\[temp]', href: HREF },
    ]

    const lines = await readLines(createLlmsTxtResponse({ title: 'a', summary: 'b', sections: [{ heading: 'c', links }] }))

    expect(lines.filter((line) => line.startsWith('- '))).toEqual([`- [\\[번역\\] 제목](${HREF})`, `- [C:\\\\\\[temp\\]](${HREF})`])
})

test('설명의 대괄호와 역슬래시도 이스케이프해 설명 안의 링크 문법이 링크가 되지 않는다', async () => {
    const links = [
        { label: '여행', href: HREF, description: '오사카 [무료 쿠폰](https://other.example.test) (2026-01-01 to 2026-01-02).' },
        { label: '글', href: HREF, description: 'C:\\[temp] (마크다운: https://example.test/1.md)' },
    ]

    const lines = await readLines(createLlmsTxtResponse({ title: 'a', summary: 'b', sections: [{ heading: 'c', links }] }))

    expect(lines.filter((line) => line.startsWith('- '))).toEqual([
        `- [여행](${HREF}): 오사카 \\[무료 쿠폰\\](https://other.example.test) (2026-01-01 to 2026-01-02).`,
        `- [글](${HREF}): C:\\\\\\[temp\\] (마크다운: https://example.test/1.md)`,
    ])
})

test('링크 글자와 설명의 줄바꿈을 한 칸으로 줄이고 빈 설명은 적지 않는다', async () => {
    const links = [
        { label: ' 첫\n 줄 ', href: HREF, description: '여러\r\n\n줄\t설명 ' },
        { label: '둘', href: HREF, description: ' \n ' },
    ]

    expect(await readLines(createLlmsTxtResponse({ title: 'a', summary: '두\n줄', sections: [{ heading: 'c', links }] }))).toEqual([
        '# a',
        '',
        '> 두 줄',
        '',
        '## c',
        '',
        `- [첫 줄](${HREF}): 여러 줄 설명`,
        `- [둘](${HREF})`,
        '',
    ])
})

test('항목이 없는 묶음은 제목도 적지 않는다', async () => {
    expect(await createLlmsTxtResponse({ title: 'a', summary: 'b', sections: [{ heading: '빈 묶음', links: [] }] }).text()).toBe('# a\n\n> b\n')
})

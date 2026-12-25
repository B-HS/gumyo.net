import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { POST } from '@tests/support/post-fixture'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const connection = mock(async () => undefined)
mock.module('next/server', () => ({ connection }))

const { GET } = await import('@app/sites/blog/llms.txt/route')

const ORIGIN = 'https://blog.gumyo.net'
const LONG_EXCERPT = `${'가'.repeat(198)}😀나다`
const LONG_DESCRIPTION = `${'가'.repeat(198)}😀…`

beforeEach(() => {
    process.env.HUB_API_URL = 'https://hub.test'
    connection.mockClear()
})

afterEach(() => {
    delete process.env.HUB_API_URL
    mock.restore()
})

const SETTINGS = {
    profile: { name: '이름', handle: '@handle', roleLabel: '', tagline: '', logBio: '', startedOn: null, location: '' },
    about: [{ id: 1, slug: 'github', sortOrder: 0, label: 'GitHub', href: 'https://github.com/example', icon: 'github' }],
    tools: [],
}

const readLines = async (posts: readonly unknown[]) => {
    stubHub(({ path }) => createDataResponse(path.startsWith('/api/blog/site-settings') ? SETTINGS : { posts }))

    return (await (await GET()).text()).split('\n')
}

test('글과 소개 링크를 요청마다 읽어 적는다', async () => {
    const lines = await readLines([POST])

    expect(connection).toHaveBeenCalledTimes(1)
    expect(lines[0]).toBe('# Hyunseok Blog')
    expect(lines[2]).toContain('이름(@handle) 의 개발 블로그입니다.')
    expect(lines.slice(4)).toEqual([
        '## 글',
        '',
        `- [첫 글](${ORIGIN}/article/7): 소개 (마크다운: ${ORIGIN}/article/7.md)`,
        '',
        '## 소개',
        '',
        '- [GitHub](https://github.com/example)',
        `- [로그](${ORIGIN}/log): 짧은 기록`,
        `- [RSS](${ORIGIN}/feed.xml)`,
        '',
    ])
})

test('제목의 대괄호를 이스케이프하고 설명문을 글자 단위로 자른다', async () => {
    expect(await readLines([{ ...POST, title: '[번역] 제목', excerpt: LONG_EXCERPT }])).toContain(
        `- [\\[번역\\] 제목](${ORIGIN}/article/7): ${LONG_DESCRIPTION} (마크다운: ${ORIGIN}/article/7.md)`,
    )
})

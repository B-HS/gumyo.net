import { describe, expect, test } from 'bun:test'
import { POST } from '@tests/support/post-fixture'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { renderToStaticMarkup } = await import('react-dom/server')
const { fitOgTags } = await import('@features/blog/og/fit-og-tags')
const { OgArticleCard } = await import('@features/blog/og/og-article-card')
const { OgSiteCard } = await import('@features/blog/og/og-site-card')
const { measureOgTextEm } = await import('@features/og/measure-og-text')

const GITHUB_CELL_WIDTH = 247
const GITHUB_VALUE_PATTERN = /font-size:(\d+)px[^>]*>(github\.com\/[^<]*)</

const PROFILE = {
    name: '홍길동',
    handle: 'sample',
    roleLabel: 'Engineer',
    tagline: 'TAGLINE',
    logBio: '',
    startedOn: '2024-01-01',
    location: 'Seoul',
}

const readGithubValue = (accountLength: number) => {
    const githubHref = `https://github.com/${'a'.repeat(accountLength)}`
    const [, fontSize, text] = GITHUB_VALUE_PATTERN.exec(renderToStaticMarkup(<OgSiteCard profile={PROFILE} githubHref={githubHref} />)) ?? []

    return { fontSize: Number(fontSize), text: text ?? '' }
}

describe('OgSiteCard', () => {
    test.each([4, 5, 14, 16, 17, 39])('GitHub 아이디가 %d자여도 칸을 넘지 않는다', (accountLength) => {
        const { fontSize, text } = readGithubValue(accountLength)

        expect(text).toStartWith('github.com/a')
        expect(measureOgTextEm(text, 'mono') * fontSize).toBeLessThanOrEqual(GITHUB_CELL_WIDTH)
    })

    test('들어가는 주소는 크기를 그대로 두고, 가장 작은 크기로도 넘치면 말줄임표를 붙인다', () => {
        expect(readGithubValue(4)).toEqual({ fontSize: 26, text: 'github.com/aaaa' })
        expect(readGithubValue(14).text).not.toContain('…')
        expect(readGithubValue(39).text).toEndWith('…')
    })

    test('GitHub 주소가 없으면 칸을 그리지 않는다', () => {
        expect(renderToStaticMarkup(<OgSiteCard profile={PROFILE} githubHref={null} />)).not.toContain('GITHUB')
    })
})

describe('OgArticleCard', () => {
    test('분류와 태그가 없는 글, 공지 글을 나누어 그린다', () => {
        const plain = renderToStaticMarkup(<OgArticleCard post={{ ...POST, tags: [] }} variant='card' />)
        const notice = renderToStaticMarkup(<OgArticleCard post={{ ...POST, isNotice: true }} variant='card' />)

        expect(plain).not.toContain('TAGS')
        expect(plain).not.toContain('NOTICE')
        expect(notice).toContain('NOTICE')
        expect(notice).toContain('#bun')
    })

    test('칸에 들어가지 않는 태그는 개수로 줄인다', () => {
        expect(fitOgTags(['bun', 'next'], 400)).toEqual({ labels: ['#bun', '#next'], overflowLabel: null })
        expect(fitOgTags(['typescript', 'javascript', 'react'], 220)).toEqual({ labels: ['#typescript'], overflowLabel: '+2' })
    })
})

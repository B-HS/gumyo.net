import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { PROVIDERS } from '@scripts/trender/providers'

const HUB_PROVIDER_IDS = [
    'zenn-ai',
    'zenn-llm',
    'qiita-ai',
    'qiita-llm',
    'geeknews',
    'aitimes',
    'yozm',
    'naver-d2',
    'kakaotech',
    'itmedia',
    'publickey',
    'hatena-it',
    'openai',
    'anthropic',
    'huggingface',
    'deepmind',
    'google-research',
    'simon-willison',
    'raschka',
    'marktechpost',
]

const stubPages = (pages: Record<string, unknown>) => {
    const reply = async (input: Parameters<typeof fetch>[0]) => {
        const page = pages[String(input)]
        if (page === undefined) throw new Error(`준비하지 않은 주소다: ${String(input)}`)
        return typeof page === 'string' ? new Response(page) : Response.json(page)
    }
    spyOn(globalThis, 'fetch').mockImplementation(Object.assign(reply, { preconnect: fetch.preconnect }))
}

const findProvider = (id: string) => {
    const provider = PROVIDERS.find((candidate) => candidate.id === id)
    if (!provider) throw new Error(`없는 수집 대상이다: ${id}`)
    return provider
}

const collectFirst = async (id: string) => {
    const provider = findProvider(id)
    const [item] = await provider.list()
    if (!item) throw new Error('글이 없다')
    return { item, body: item.content ?? (await provider.fetchBody?.(item)) }
}

const createRss = (link: string, content = '') =>
    `<rss><channel><item><title>제목</title><link>${link}</link><pubDate>2026-07-01 07:00:00</pubDate><description>요약</description><content:encoded>${content}</content:encoded></item></channel></rss>`

afterEach(() => mock.restore())

test('수집 대상의 이름이 hub 가 받는 목록과 같다', () => {
    expect(PROVIDERS.map(({ id }) => id)).toEqual(HUB_PROVIDER_IDS)
})

test('Zenn 은 목록과 본문을 따로 읽는다', async () => {
    stubPages({
        'https://zenn.dev/api/articles?topicname=ai&order=latest': {
            articles: [{ title: '題', path: '/user/articles/slug-1', published_at: '2026-07-01T07:00:00.000+09:00' }],
        },
        'https://zenn.dev/api/articles/slug-1': { article: { body_html: '<p>本文</p>' } },
    })
    const { item, body } = await collectFirst('zenn-ai')
    expect(item).toMatchObject({ url: 'https://zenn.dev/user/articles/slug-1', lang: 'ja', publishedAt: '2026-06-30T22:00:00.000Z' })
    expect(body).toBe('<p>本文</p>')
})

test('Qiita 는 목록에 본문이 있다', async () => {
    stubPages({
        'https://qiita.com/api/v2/items?query=tag%3Allm%20stocks%3A%3E30&per_page=20': [
            { title: '題', url: 'https://qiita.com/u/items/1', created_at: '2026-07-01T07:00:00+09:00', rendered_body: '<p>本文</p>' },
        ],
    })
    expect((await collectFirst('qiita-llm')).body).toBe('<p>本文</p>')
})

test('외부 JSON 의 모양이 바뀌면 실패다', async () => {
    stubPages({
        'https://zenn.dev/api/articles?topicname=llm&order=latest': { articles: [{ title: '題', path: null }] },
        'https://qiita.com/api/v2/items?query=tag%3Aai%20stocks%3A%3E30&per_page=20': { message: 'error' },
    })
    await expect(findProvider('zenn-llm').list()).rejects.toThrow()
    await expect(findProvider('qiita-ai').list()).rejects.toThrow()
})

test('기사 화면에서 본문을 읽는 소스는 피드의 본문을 쓰지 않는다', async () => {
    stubPages({
        'https://news.hada.io/rss/news': createRss('https://news.hada.io/topic?id=1', '짧은 본문'),
        'https://news.hada.io/topic?id=1': '<div id="topic_contents"><p>긴 본문</p></div>',
        'https://tech.kakao.com/feed': createRss('https://tech.kakao.com/posts/1'),
        'https://tech.kakao.com/posts/1': '<script id="__NUXT_DATA__">["<p>카카오 본문</p>"]</script>',
    })
    const { item, body } = await collectFirst('geeknews')
    expect(item).toMatchObject({ summary: '요약', content: null, publishedAt: '2026-06-30T22:00:00.000Z' })
    expect(body).toBe('<p>긴 본문</p>')
    expect((await collectFirst('kakaotech')).body).toBe('<p>카카오 본문</p>')
})

test('본문이 피드에 있는 소스는 본문이 없을 때 요약을 쓴다', async () => {
    stubPages({ 'https://yozm.wishket.com/magazine/feed/': createRss('https://yozm.wishket.com/magazine/detail/1') })
    expect((await collectFirst('yozm')).body).toBe('요약')
})

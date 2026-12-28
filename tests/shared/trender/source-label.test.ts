import { describe, expect, test } from 'bun:test'
import { getHostname, getSourceNames, sourceBadges, sourceLabel } from '@shared/trender/lib/source-label'

test('호스트에서 www. 를 빼고, 주소가 아니면 그대로 둔다', () => {
    expect(getHostname('https://www.aitimes.com/rss/allArticle.xml')).toBe('aitimes.com')
    expect(getHostname('주소가 아님')).toBe('주소가 아님')
})

test.each([
    ['qiita:tag:ai', 'Qiita', ['Qiita', 'AI']],
    ['https://qiita.com/tags/ai/feed', 'Qiita', ['Qiita']],
    ['zenn:topic:llm', 'Zenn', ['Zenn', 'LLM']],
    ['https://zenn.dev/feed', 'Zenn', ['Zenn']],
    ['https://www.aitimes.com/rss/allArticle.xml', 'AI타임스', ['AI타임스']],
    ['https://www.itworld.co.kr/feed/', 'ITWorld Korea', ['ITWorld Korea']],
    ['https://zenn.dev/p/mkj/feed', 'Zenn', ['Zenn']],
    ['hyun-hub', 'HYUN-HUB', ['HYUN-HUB']],
    ['https://unknown.test/feed', 'unknown.test', ['unknown.test']],
])('%s 의 묶는 이름과 출처', (sourceValue, label, badges) => {
    expect(sourceLabel(sourceValue)).toBe(label)
    expect(sourceBadges(sourceValue)).toEqual(badges)
})

describe('기업 이름과 매체 이름', () => {
    test('다르면 기업을 앞에 두고 둘 다 준다', () => {
        expect(getSourceNames({ vendor: 'google', sourceValue: 'https://deepmind.google/blog/rss.xml' })).toEqual(['Google', 'DeepMind'])
    })

    test('같으면 하나만 준다', () => {
        expect(getSourceNames({ vendor: 'openai', sourceValue: 'https://openai.com/news/rss.xml' })).toEqual(['OpenAI'])
    })

    test('기업 소스가 아니면 주제까지 붙인 매체 이름이다', () => {
        expect(getSourceNames({ vendor: null, sourceValue: 'qiita:tag:ai' })).toEqual(['Qiita AI'])
    })
})

import { expect, test } from 'bun:test'
import { getHostname, sourceBadges, sourceLabel } from '@shared/lib/source-label'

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

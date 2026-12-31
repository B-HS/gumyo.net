import { describe, expect, test } from 'bun:test'
import { getSourceNames } from '@shared/trender/lib/source-names'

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

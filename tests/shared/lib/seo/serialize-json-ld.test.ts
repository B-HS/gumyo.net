import { expect, test } from 'bun:test'
import { serializeJsonLd } from '@shared/lib/seo/serialize-json-ld'

const ATTACK = '</script><script>alert("a" && 1)</script>'

test('사용자 글이 script 태그를 닫지 못하고 읽으면 원래 글과 같다', () => {
    const serialized = serializeJsonLd([{ '@type': 'Thing', 'name': ATTACK }])

    expect(serialized).not.toMatch(/[<>&]/)
    expect(JSON.parse(serialized)).toEqual({ '@context': 'https://schema.org', '@graph': [{ '@type': 'Thing', 'name': ATTACK }] })
})

test('값이 undefined 인 속성은 출력하지 않는다', () => {
    expect(serializeJsonLd([{ '@type': 'Thing', 'image': undefined }])).toBe('{"@context":"https://schema.org","@graph":[{"@type":"Thing"}]}')
})

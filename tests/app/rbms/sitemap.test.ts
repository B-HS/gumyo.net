import { expect, mock, test } from 'bun:test'

mock.module('next/server', () => ({ connection: async () => undefined }))

const { default: sitemap } = await import('@app/sites/rbms/sitemap')

test('공개 화면 여덟 개를 언어마다 넣는다', async () => {
    const entries = await sitemap()

    expect(entries).toHaveLength(24)
    expect(entries.slice(0, 4).map(({ url }) => url)).toEqual([
        'https://bms.hyuns.uk',
        'https://bms.hyuns.uk/ja',
        'https://bms.hyuns.uk/en',
        'https://bms.hyuns.uk/search',
    ])
    expect(entries.every(({ url }) => !/settings|admin|folders|\/ai/.test(url))).toBe(true)
})

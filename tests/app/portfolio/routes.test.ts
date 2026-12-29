import { expect, test } from 'bun:test'
import sitemap from '@app/sites/portfolio/sitemap'
import { GET as getOgImage } from '@app/sites/portfolio/og/site/route'
import { getProjects } from '@entities/portfolio/project/project'

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47]

test('sitemap 에는 첫 화면과 프로젝트가 언어마다 있고 인쇄 화면은 없다', () => {
    const entries = sitemap()
    const urls = entries.map(({ url }) => url)

    expect(urls).toHaveLength((getProjects().length + 1) * 2)
    expect(urls).toEqual(expect.arrayContaining(['https://pf.hyns.dev/ko', 'https://pf.hyns.dev/ja/02-kataru']))
    expect(urls.filter((url) => url.includes('print'))).toEqual([])
    expect(entries[0]?.alternates?.languages).toEqual({
        'ko': 'https://pf.hyns.dev/ko',
        'ja': 'https://pf.hyns.dev/ja',
        'x-default': 'https://pf.hyns.dev/ko',
    })
})

test('공유 그림은 PNG 다', async () => {
    const response = await getOgImage()

    expect(response.headers.get('content-type')).toBe('image/png')
    expect([...new Uint8Array(await response.arrayBuffer()).slice(0, PNG_SIGNATURE.length)]).toEqual(PNG_SIGNATURE)
})

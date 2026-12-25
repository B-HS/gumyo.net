import { describe, expect, test } from 'bun:test'
import { GET as getBadge } from '@app/sites/badge/robots.txt/route'
import { GET as getBlog } from '@app/sites/blog/robots.txt/route'
import { GET as getCalendar } from '@app/sites/calendar/robots.txt/route'
import { GET as getGumyo } from '@app/sites/gumyo/robots.txt/route'
import { GET as getIidxRank } from '@app/sites/iidx-rank/robots.txt/route'
import { GET as getKeyboardStudio } from '@app/sites/keyboard-studio/robots.txt/route'
import { GET as getLuck } from '@app/sites/luck/robots.txt/route'
import { GET as getMail } from '@app/sites/mail/robots.txt/route'
import { GET as getPortfolio } from '@app/sites/portfolio/robots.txt/route'
import { GET as getResume } from '@app/sites/resume/robots.txt/route'
import { GET as getRirekisyo } from '@app/sites/rirekisyo/robots.txt/route'
import { GET as getScanCropper } from '@app/sites/scan-cropper/robots.txt/route'
import { GET as getStorage } from '@app/sites/storage/robots.txt/route'
import { GET as getTrender } from '@app/sites/trender/robots.txt/route'
import { GET as getTrip } from '@app/sites/trip/robots.txt/route'

const OPEN_RULES = 'User-Agent: *\nAllow: /\n'

const readLines = async (response: Response) => (await response.text()).split('\n')

describe('사이트의 robots.txt', () => {
    test.each([
        ['blog', getBlog, 'https://blog.gumyo.net/sitemap.xml'],
        ['iidx-rank', getIidxRank, 'https://iidx.hyns.dev/sitemap.xml'],
        ['portfolio', getPortfolio, 'https://pf.hyns.dev/sitemap.xml'],
        ['resume', getResume, 'https://resume.gumyo.net/sitemap.xml'],
        ['scan-cropper', getScanCropper, 'https://photo.hyns.dev/sitemap.xml'],
        ['storage', getStorage, 'https://storage.gumyo.net/sitemap.xml'],
        ['trip', getTrip, 'https://trip.gumyo.net/sitemap.xml'],
    ])('%s 는 자기 sitemap 을 가리킨다', async (_site, get, sitemap) => {
        expect(await readLines(get())).toContain(`Sitemap: ${sitemap}`)
    })

    test.each([
        ['badge', getBadge],
        ['calendar', getCalendar],
        ['gumyo', getGumyo],
        ['keyboard-studio', getKeyboardStudio],
        ['luck', getLuck],
        ['mail', getMail],
        ['rirekisyo', getRirekisyo],
        ['trender', getTrender],
    ])('sitemap 이 없는 %s 에는 Sitemap 줄이 없다', async (_site, get) => {
        expect(await get().text()).not.toContain('Sitemap')
    })

    test.each([
        ['badge', getBadge, OPEN_RULES],
        ['keyboard-studio', getKeyboardStudio, OPEN_RULES],
        ['luck', getLuck, OPEN_RULES],
        ['portfolio', getPortfolio, `${OPEN_RULES}\nSitemap: https://pf.hyns.dev/sitemap.xml\n`],
        ['resume', getResume, `${OPEN_RULES}\nSitemap: https://resume.gumyo.net/sitemap.xml\n`],
    ])('%s 는 전체를 연다', async (_site, get, text) => {
        expect(await get().text()).toBe(text)
    })

    test.each([
        ['blog', getBlog],
        ['calendar', getCalendar],
        ['gumyo', getGumyo],
        ['iidx-rank', getIidxRank],
        ['scan-cropper', getScanCropper],
        ['storage', getStorage],
        ['trip', getTrip],
    ])('%s 는 일부만 막고 나머지를 연다', async (_site, get) => {
        const lines = await readLines(get())

        expect(lines).toContain('Allow: /')
        expect(lines).not.toContain('Disallow: /')
    })

    test.each([
        ['mail', getMail],
        ['rirekisyo', getRirekisyo],
        ['trender', getTrender],
    ])('%s 는 전체를 막고 Allow 를 적지 않는다', async (_site, get) => {
        expect(await get().text()).toBe('User-Agent: *\nDisallow: /\n')
    })

    test('blog 는 ClaudeBot 에 그림과 원문 주소를 더 막고 간격을 둔다', async () => {
        const [common, claudeBot] = (await getBlog().text()).split('\n\n')

        expect(common).toContain('Disallow: /article?*tagIds=')
        expect(common).not.toContain('/md/')
        expect(claudeBot).toStartWith('User-Agent: ClaudeBot')
        expect(claudeBot).toContain('Disallow: /md/')
        expect(claudeBot).toContain('Crawl-delay: 10')
    })

    test('iidx-rank 와 trip 은 색인하지 않을 주소를 언어마다 막는다', async () => {
        expect(await readLines(getIidxRank())).toEqual(
            expect.arrayContaining([
                'Allow: /api/files/',
                'Disallow: /api/',
                'Disallow: /board/*/edit',
                'Disallow: /ja/board/*/edit',
                'Disallow: /en/import',
            ]),
        )
        expect((await readLines(getTrip())).filter((line) => line.startsWith('Disallow'))).toHaveLength(19)
    })

    test('로그인해야 하는 화면은 막고 공개 화면은 연다', async () => {
        expect(await readLines(getGumyo())).toEqual(expect.arrayContaining(['Allow: /', 'Disallow: /admin', 'Disallow: /manage']))
        expect(await getGumyo().text()).not.toContain('/policy')
        expect(await readLines(getCalendar())).toEqual(expect.arrayContaining(['Disallow: /calendar', 'Disallow: /login']))
        expect(await readLines(getStorage())).toEqual(expect.arrayContaining(['Disallow: /storage', 'Disallow: /mypage']))
        expect(await readLines(getScanCropper())).toContain('Host: photo.hyns.dev')
    })
})

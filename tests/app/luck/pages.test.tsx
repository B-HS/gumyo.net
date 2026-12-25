import { afterAll, beforeAll, beforeEach, expect, mock, setSystemTime, spyOn, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { migrate } from 'drizzle-orm/libsql/migrator'
import type { ReactNode } from 'react'
import EpisodePage, { generateMetadata as getEpisodeMetadata } from '@app/sites/luck/episode/[episode]/page'
import { generateMetadata as getNotFoundMetadata } from '@app/sites/luck/episode/[episode]/not-found'
import HomePage, { generateMetadata as getHomeMetadata } from '@app/sites/luck/page'
import { createLottoRepository } from '@entities/luck/lotto-repository'
import { NumberSelectionProvider } from '@features/luck/number-selection/number-selection-provider'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { getLuckDb } from '@shared/luck/server/db/get-db'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'

const LATEST_EPISODE = 1255
const PREVIOUS_EPISODE = LATEST_EPISODE - 1
const FAILED_EPISODE = 1238

const originalFetch = globalThis.fetch
const originalUrl = process.env.LUCK_TURSO_DATABASE_URL
const respondEmpty = mock(async () => Response.json({ data: { list: [] } }))

const createProps = (episode: number | string) => ({ params: Promise.resolve({ episode: String(episode) }) })

const saveResult = (episodeId: number) => createLottoRepository(getLuckDb()).saveResult(createLottoResult({ id: episodeId, episodeId }))

const renderPage = (page: ReactNode) =>
    render(
        <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip>
            <NumberSelectionProvider>{page}</NumberSelectionProvider>
        </SiteProviders>,
    )

beforeAll(async () => {
    process.env.LUCK_TURSO_DATABASE_URL = 'file::memory:'
    globalThis.fetch = Object.assign(respondEmpty, { preconnect: originalFetch.preconnect })
    setSystemTime(new Date('2026-12-25T12:00:00+09:00'))
    await migrate(getLuckDb(), { migrationsFolder: 'drizzle/luck' })
})

beforeEach(() => respondEmpty.mockClear())

afterAll(() => {
    setSystemTime()
    globalThis.fetch = originalFetch
    if (originalUrl === undefined) delete process.env.LUCK_TURSO_DATABASE_URL
    else process.env.LUCK_TURSO_DATABASE_URL = originalUrl
})

test('최신과 바로 앞 회차가 모두 없으면 홈은 안내를 보이고 회차의 메타데이터를 주지 않는다', async () => {
    renderPage(await HomePage())

    expect(screen.getByRole('heading', { level: 1, name: `제 ${LATEST_EPISODE}회 결과 없음` })).toBeDefined()
    expect(await getHomeMetadata()).toEqual({})
})

test('최신 회차만 없으면 홈은 바로 앞 회차의 화면과 메타데이터를 준다', async () => {
    await saveResult(PREVIOUS_EPISODE)
    renderPage(await HomePage())

    expect(screen.getByRole('heading', { level: 1, name: `제 ${PREVIOUS_EPISODE}회 당첨번호` })).toBeDefined()
    expect(screen.queryByText('최신')).toBeNull()
    expect(screen.getByRole('link', { name: '다음 회차' }).getAttribute('href')).toBe(`/episode/${LATEST_EPISODE}`)
    expect((await getHomeMetadata()).alternates?.canonical).toBe(`https://luck.gumyo.net/episode/${PREVIOUS_EPISODE}`)
})

test('회차의 제목, 설명, 주소, 그림은 옛 앱과 같고 운영 주소를 쓴다', async () => {
    const title = `제 ${PREVIOUS_EPISODE}회 추첨결과 - 로또 6/45`
    const description = '1, 7, 9, 17, 27, 38 + 31'
    const url = `https://luck.gumyo.net/episode/${PREVIOUS_EPISODE}`
    const images = [{ url: `https://luck.gumyo.net/og/${PREVIOUS_EPISODE}`, width: 1200, height: 630, alt: `제 ${PREVIOUS_EPISODE}회 추첨결과` }]

    expect(await getEpisodeMetadata(createProps(PREVIOUS_EPISODE))).toMatchObject({
        title: { absolute: title },
        description,
        alternates: { canonical: url },
        openGraph: { type: 'website', title, description, url, images },
        twitter: { card: 'summary_large_image', title, description, images },
    })
})

test('결과가 없는 회차는 404 이고 화면과 404 화면이 같은 제목을 준다', async () => {
    const metadata = await getEpisodeMetadata(createProps(3))

    expect(metadata).toEqual({ title: { absolute: '제 3회 - 로또 6/45' } })
    expect(await getNotFoundMetadata(createProps(3))).toEqual(metadata)
    await expect(EpisodePage(createProps(3))).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' })
})

test.each(['abc', '0', '-1', '10000', '1.5'])('잘못된 회차 %s 는 홈으로 보내고 외부를 부르지 않는다', async (episode) => {
    expect(await getEpisodeMetadata(createProps(episode))).toEqual({})
    await expect(EpisodePage(createProps(episode))).rejects.toMatchObject({ digest: expect.stringMatching(/^NEXT_REDIRECT;.*;\/;307;$/) })
    expect(respondEmpty).not.toHaveBeenCalled()
})

test('DB 조회가 실패하면 404 가 아니라 오류로 나간다', async () => {
    const findFirst = spyOn(getLuckDb().query.lottoResults, 'findFirst').mockImplementation((() => {
        throw new Error('DB 연결 실패')
    }) as never)

    try {
        await expect(EpisodePage(createProps(FAILED_EPISODE))).rejects.toThrow('DB 연결 실패')
        await expect(getEpisodeMetadata(createProps(FAILED_EPISODE))).rejects.toThrow('DB 연결 실패')
    } finally {
        findFirst.mockRestore()
    }
    expect(respondEmpty).not.toHaveBeenCalled()
})

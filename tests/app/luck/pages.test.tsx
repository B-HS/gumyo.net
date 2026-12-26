import { afterAll, beforeEach, expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { NumberSelectionProvider } from '@features/luck/number-selection/number-selection-provider'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'
import { stubLuckHub, VISITOR_ADDRESS } from '@tests/support/luck/stub-luck-hub'
import { createErrorResponse } from '@tests/support/stub-hub'

const { default: EpisodePage, generateMetadata: getEpisodeMetadata } = await import('@app/sites/luck/episode/[episode]/page')
const { generateMetadata: getNotFoundMetadata } = await import('@app/sites/luck/episode/[episode]/not-found')
const { default: HomePage, generateMetadata: getHomeMetadata } = await import('@app/sites/luck/page')

const LATEST_EPISODE = 1255
const PREVIOUS_EPISODE = LATEST_EPISODE - 1
const FAILED_EPISODE = 1238

const hub = stubLuckHub(LATEST_EPISODE)

const createProps = (episode: number | string) => ({ params: Promise.resolve({ episode: String(episode) }) })

const saveResult = (episodeId: number) => hub.saveResult(createLottoResult({ id: episodeId, episodeId }))

const renderPage = (page: ReactNode) =>
    render(
        <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip>
            <NumberSelectionProvider>{page}</NumberSelectionProvider>
        </SiteProviders>,
    )

beforeEach(() => {
    hub.requests.length = 0
    hub.setFailure(null)
})

afterAll(hub.restore)

test('최신과 바로 앞 회차가 모두 없으면 홈은 안내를 보이고 회차의 메타데이터를 주지 않는다', async () => {
    renderPage(await HomePage())

    expect(screen.getByRole('heading', { level: 1, name: `제 ${LATEST_EPISODE}회 결과 없음` })).toBeDefined()
    expect(await getHomeMetadata()).toEqual({})
})

test('최신 회차만 없으면 홈은 바로 앞 회차의 화면과 메타데이터를 준다', async () => {
    saveResult(PREVIOUS_EPISODE)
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
    expect(hub.requests).toEqual([])
})

test('화면은 최근 20회까지 한 번에 묻고 방문자의 주소를 넘긴다', async () => {
    await HomePage()
    await EpisodePage(createProps(`0${PREVIOUS_EPISODE}`))

    expect(hub.requests.map(({ path }) => path)).toEqual(['/api/luck/results/latest?recent=20', `/api/luck/results/${PREVIOUS_EPISODE}?recent=20`])
    expect(hub.requests.map(({ headers }) => headers.get('X-Forwarded-For'))).toEqual([VISITOR_ADDRESS, VISITOR_ADDRESS])
})

test('hub 가 실패하면 404 가 아니라 오류로 나간다', async () => {
    hub.setFailure(() => createErrorResponse(500, 'INTERNAL_ERROR', '거절'))

    await expect(EpisodePage(createProps(FAILED_EPISODE))).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
    await expect(getEpisodeMetadata(createProps(FAILED_EPISODE))).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
    await expect(HomePage()).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
    await expect(getHomeMetadata()).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
})

test('hub 의 한도를 넘으면 화면은 결과 없음이 아니라 오류로 나간다', async () => {
    hub.setFailure(() => createErrorResponse(429, 'RATE_LIMIT_EXCEEDED', '거절'))

    await expect(HomePage()).rejects.toMatchObject({ status: 429 })
    await expect(EpisodePage(createProps(PREVIOUS_EPISODE))).rejects.toMatchObject({ status: 429 })
})

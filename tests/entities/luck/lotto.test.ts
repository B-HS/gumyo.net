import { afterAll, expect, test } from 'bun:test'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'
import { stubLuckHub } from '@tests/support/luck/stub-luck-hub'

const { getEpisodeDraws, getEpisodeResult, getNewestDraws, listEpisodes } = await import('@entities/luck/lotto')

const LATEST_EPISODE = 1255
const PREVIOUS_EPISODE = LATEST_EPISODE - 1

const hub = stubLuckHub(LATEST_EPISODE)
const previousResult = createLottoResult({ episodeId: PREVIOUS_EPISODE })
hub.saveResult(previousResult)
hub.setEpisodes([
    { id: LATEST_EPISODE, drawDate: null, isDrawn: false },
    { id: PREVIOUS_EPISODE, drawDate: '20260207', isDrawn: true },
])

afterAll(hub.restore)

test('최신 회차의 결과가 아직 없으면 바로 앞 회차를 준다', async () => {
    expect(await getNewestDraws()).toEqual({ latestEpisode: LATEST_EPISODE, result: previousResult, recentResults: [previousResult] })
})

test('한 회차, 최근 회차, 회차 목록을 준다', async () => {
    expect(await getEpisodeResult(PREVIOUS_EPISODE)).toEqual({ latestEpisode: LATEST_EPISODE, result: previousResult })
    expect((await getEpisodeDraws(PREVIOUS_EPISODE)).recentResults).toEqual([previousResult])
    expect(await getEpisodeDraws(3)).toEqual({ latestEpisode: LATEST_EPISODE, result: null, recentResults: [] })
    expect(await listEpisodes(1, 0)).toEqual([{ id: LATEST_EPISODE, drawDate: null, isDrawn: false }])
})

import { expect, mock, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const TRIP = { title: '타이베이 여행', destination: '타이베이', startDate: '2026-11-05', endDate: '2026-11-09' }
const PNG_WIDTH_OFFSET = 16
const PNG_HEIGHT_OFFSET = 20

const getPublicTrip = mock<(slug: string) => Promise<typeof TRIP | null>>(async () => TRIP)
void mock.module('@entities/trip/trip/trip.cache', () => ({ getPublicTrip }))

const { GET } = await import('@app/sites/trip/og/trip/[slug]/route')

const request = async () => {
    const response = await GET(new Request('https://trip.gumyo.net/og/trip/taipei'), { params: Promise.resolve({ slug: 'taipei' }) })
    const png = Buffer.from(await response.arrayBuffer())
    return {
        status: response.status,
        cacheControl: response.headers.get('cache-control'),
        size: [png.readUInt32BE(PNG_WIDTH_OFFSET), png.readUInt32BE(PNG_HEIGHT_OFFSET)],
        png,
    }
}

test('공개 여행의 그림은 공통 저장 시간을 쓴다', async () => {
    expect(await request()).toMatchObject({ status: 200, cacheControl: 'public, s-maxage=3600, stale-while-revalidate=86400', size: [1200, 630] })
    expect(getPublicTrip).toHaveBeenCalledWith('taipei')
})

test('비공개이거나 없는 여행과 DB 오류에는 같은 기본 그림을 짧게 저장한다', async () => {
    getPublicTrip.mockResolvedValueOnce(null)
    const missing = await request()
    getPublicTrip.mockRejectedValueOnce(new Error('DB'))
    const failed = await request()

    expect(missing).toMatchObject({ status: 200, cacheControl: 'public, s-maxage=60', size: [1200, 630] })
    expect(failed).toEqual(missing)
    expect((await request()).png.equals(missing.png)).toBe(false)
})

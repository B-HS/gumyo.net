import { expect, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { GET } = await import('@app/sites/iidx-rank/og/route')
const { IIDX_RANK_OG_IMAGE } = await import('@shared/iidx-rank/constants/og-image')

const PNG_WIDTH_OFFSET = 16
const PNG_HEIGHT_OFFSET = 20

test('공유 그림은 메타데이터에 적은 크기의 PNG 다', async () => {
    const response = GET()
    const png = Buffer.from(await response.arrayBuffer())

    expect(response.headers.get('content-type')).toBe('image/png')
    expect([png.readUInt32BE(PNG_WIDTH_OFFSET), png.readUInt32BE(PNG_HEIGHT_OFFSET)]).toEqual([IIDX_RANK_OG_IMAGE.width, IIDX_RANK_OG_IMAGE.height])
})

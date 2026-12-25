import { expect, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { GET } = await import('@app/sites/calendar/og/route')
const { CALENDAR_OG_IMAGE } = await import('@shared/calendar/constants/og-image')

const PNG_WIDTH_OFFSET = 16
const PNG_HEIGHT_OFFSET = 20

test('공유 그림은 메타데이터에 적은 크기의 PNG 다', async () => {
    const response = GET()
    const png = Buffer.from(await response.arrayBuffer())

    expect(response.headers.get('content-type')).toBe('image/png')
    expect({ width: png.readUInt32BE(PNG_WIDTH_OFFSET), height: png.readUInt32BE(PNG_HEIGHT_OFFSET) }).toEqual({
        width: CALENDAR_OG_IMAGE.width,
        height: CALENDAR_OG_IMAGE.height,
    })
})

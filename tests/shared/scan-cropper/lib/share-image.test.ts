import { afterEach, describe, expect, mock, test } from 'bun:test'
import { isFileShareSupported, isMobileShareContext, shareImage } from '@shared/scan-cropper/lib/share-image'

const MAC_USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
const IPHONE_USER_AGENT = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)'

const setNavigator = (values: Record<string, unknown>) =>
    Object.entries(values).forEach(([name, value]) => Object.defineProperty(navigator, name, { value, configurable: true }))

afterEach(() => {
    ;['userAgent', 'maxTouchPoints', 'share', 'canShare'].forEach((name) => Reflect.deleteProperty(navigator, name))
})

describe('isMobileShareContext', () => {
    test.each([
        ['Macintosh 로 보이는 iPad', MAC_USER_AGENT, 5, true],
        ['Mac', MAC_USER_AGENT, 0, false],
        ['iPhone', IPHONE_USER_AGENT, 5, true],
    ])('%s 를 가린다', (_name, userAgent, maxTouchPoints, isMobile) => {
        setNavigator({ userAgent, maxTouchPoints })
        expect(isMobileShareContext()).toBe(isMobile)
    })
})

describe('isFileShareSupported', () => {
    test('공유 함수가 없으면 지원하지 않는다', () => {
        setNavigator({ share: undefined, canShare: undefined })
        expect(isFileShareSupported()).toBe(false)
    })

    test('파일을 공유할 수 있는지 브라우저에 묻는다', () => {
        setNavigator({ share: mock(), canShare: () => true })
        expect(isFileShareSupported()).toBe(true)
        setNavigator({ canShare: () => false })
        expect(isFileShareSupported()).toBe(false)
    })

    test('확인하다 오류가 나면 지원하지 않는 것으로 본다', () => {
        setNavigator({
            share: mock(),
            canShare: () => {
                throw new TypeError('unsupported')
            },
        })
        expect(isFileShareSupported()).toBe(false)
    })
})

describe('shareImage', () => {
    test('형식에 맞는 파일 하나를 제목과 함께 넘긴다', async () => {
        const share = mock<(data: ShareData) => Promise<void>>().mockResolvedValue(undefined)
        setNavigator({ share })
        await shareImage(new Blob(['x']), 'receipt.jpg', 'jpeg', 'Photo Scanner')

        const data = share.mock.calls[0]?.[0]
        expect(data?.title).toBe('Photo Scanner')
        expect(data?.files).toHaveLength(1)
        expect(data?.files?.[0]?.name).toBe('receipt.jpg')
        expect(data?.files?.[0]?.type).toBe('image/jpeg')
    })

    test('공유 함수가 없으면 오류를 낸다', async () => {
        setNavigator({ share: undefined })
        await expect(shareImage(new Blob(['x']), 'receipt.png', 'png', 'Photo Scanner')).rejects.toThrow('share-unavailable')
    })
})

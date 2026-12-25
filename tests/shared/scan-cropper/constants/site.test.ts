import { expect, test } from 'bun:test'
import { SITES } from '@shared/constants/site'
import { REPOSITORY_URL, SHARE_IMAGE, SITE_SHORT_NAME } from '@shared/scan-cropper/constants/site'
import { getShareImage } from '@shared/scan-cropper/lib/get-share-image'

test('소스 링크가 지금 레포를 가리킨다', () => {
    expect(REPOSITORY_URL).toBe('https://github.com/B-HS/gumyo.net')
})

test('짧은 이름은 사이트 이름의 앞부분이다', () => {
    expect(SITES['scan-cropper'].name.startsWith(SITE_SHORT_NAME)).toBe(true)
})

test('공유 그림의 설명은 언어마다 다르다', () => {
    const images = [getShareImage('ko'), getShareImage('ja'), getShareImage('en')]

    expect(images).toMatchObject([SHARE_IMAGE, SHARE_IMAGE, SHARE_IMAGE])
    expect(new Set(images.map(({ alt }) => alt)).size).toBe(images.length)
})

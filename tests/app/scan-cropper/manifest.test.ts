import { expect, test } from 'bun:test'
import { join } from 'node:path'
import sharp from 'sharp'
import { GET } from '@app/sites/scan-cropper/manifest.webmanifest/route'

const PUBLIC_DIR = join(import.meta.dir, '../../../public/sites/scan-cropper')

test('설치한 앱을 가르는 값과 형식 머리글을 지킨다', async () => {
    const response = GET()

    expect(response.headers.get('content-type')).toBe('application/manifest+json')
    expect(await response.json()).toMatchObject({
        id: '/',
        start_url: '/',
        scope: '/',
        name: 'Photo Scanner & Cropper',
        short_name: 'Photo Scanner',
        background_color: '#f5f2eb',
        theme_color: '#f5f2eb',
    })
})

test('아이콘 파일이 있고 적은 크기와 같다', async () => {
    const { icons }: { icons: { src: string; sizes: string }[] } = await GET().json()
    const sizes = await Promise.all(
        icons.map(async ({ src }) => {
            const { width, height } = await sharp(join(PUBLIC_DIR, src)).metadata()
            return `${width}x${height}`
        }),
    )

    expect(sizes).toEqual(icons.map((icon) => icon.sizes))
})

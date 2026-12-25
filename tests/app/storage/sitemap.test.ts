import { expect, test } from 'bun:test'
import sitemap from '@app/sites/storage/sitemap'

test('sitemap 에는 공개 화면 두 개의 주소만 있다', () => {
    expect(sitemap()).toEqual([{ url: 'https://storage.gumyo.net' }, { url: 'https://storage.gumyo.net/login' }])
})

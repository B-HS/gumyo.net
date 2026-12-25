import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { SiteProviders } = await import('@shared/providers/site-providers.client')

test('서버가 그린 테마 스크립트에 nonce 를 붙인다', () => {
    expect(renderToStaticMarkup(<SiteProviders theme={DEFAULT_SITE_THEME} nonce='abc' />)).toContain('<script nonce="abc">')
})

test('nonce 를 넘기지 않으면 속성이 없다', () => {
    expect(renderToStaticMarkup(<SiteProviders theme={DEFAULT_SITE_THEME} />)).toContain('<script>')
})

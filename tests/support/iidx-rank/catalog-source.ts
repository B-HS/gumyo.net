import { readFileSync } from 'node:fs'
import { CATALOG_SOURCE_URLS } from '@entities/iidx-rank/catalog/catalog.parser'

const readFixture = (name: string) => readFileSync(new URL(`../../fixtures/iidx-rank/${name}.html`, import.meta.url), 'utf8')

export const CATALOG_HTML = { normal: readFixture('catalog-normal'), hard: readFixture('catalog-hard'), intro: readFixture('catalog-intro') }

const HTML_BY_URL = new Map([
    [CATALOG_SOURCE_URLS.normal, CATALOG_HTML.normal],
    [CATALOG_SOURCE_URLS.hard, CATALOG_HTML.hard],
    [CATALOG_SOURCE_URLS.intro, CATALOG_HTML.intro],
])

/** Answers the three sheets of the source from the fixtures. Any other address gets a 404, so a test never reaches the network. */
export const respondFromFixtures = async (url: string) => {
    const html = HTML_BY_URL.get(url)
    return html === undefined ? new Response(null, { status: 404 }) : new Response(html)
}

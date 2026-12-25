import { describe, expect, test } from 'bun:test'
import { createScanCropperGraph } from '@features/scan-cropper/json-ld/create-scan-cropper-graph'
import { LOCALES } from '@shared/i18n/locale'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'

const ORIGIN = 'https://photo.hyns.dev'
const PAGE_URLS = { ko: `${ORIGIN}/ko`, ja: `${ORIGIN}/ja`, en: ORIGIN }

describe.each([...LOCALES])('%s 의 구조화 데이터', (locale) => {
    const graph = createScanCropperGraph(locale)
    const findNode = (type: string) => graph.find((node) => node['@type'] === type)

    test('노드의 종류와 @id 를 지킨다', () => {
        expect(graph.map((node) => [node['@type'], node['@id']])).toEqual([
            ['WebSite', `${ORIGIN}/#website`],
            ['WebPage', `${PAGE_URLS[locale]}#webpage`],
            ['WebApplication', `${ORIGIN}/#app`],
            ['Person', `${ORIGIN}/#person`],
            ['ImageObject', `${ORIGIN}/#primaryimage`],
        ])
    })

    test('화면과 앱의 문구가 그 언어다', () => {
        const { hero, seo } = SCAN_CROPPER_CATALOGS[locale]

        expect(findNode('WebPage')).toMatchObject({ url: PAGE_URLS[locale], name: seo.title, inLanguage: locale })
        expect(findNode('WebApplication')).toMatchObject({
            offers: { price: 0, availability: 'https://schema.org/InStock' },
            featureList: [
                hero.feature1.title,
                hero.feature2.title,
                hero.feature3.title,
                seo.step1.title,
                seo.step2.title,
                seo.step3.title,
                seo.step4.title,
            ],
        })
    })
})

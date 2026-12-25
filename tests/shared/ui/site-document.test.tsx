import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { SiteDocument } from '@shared/ui/site-document'

const readRootTag = (html: string) => /<html[^>]*>/.exec(html)?.[0]

test('언어와 팔레트를 html 에 적고 테마는 고정한 사이트에만 적는다', () => {
    const free = readRootTag(renderToStaticMarkup(<SiteDocument lang='ko'>본문</SiteDocument>))
    const fixed = readRootTag(
        renderToStaticMarkup(
            <SiteDocument lang='ja' palette='warm' fixedTheme='light'>
                본문
            </SiteDocument>,
        ),
    )

    expect([free, fixed]).toEqual([
        '<html lang="ko" data-scroll-behavior="smooth" data-palette="neutral" data-radius="micro">',
        '<html lang="ja" data-scroll-behavior="smooth" data-palette="warm" data-radius="micro" data-theme="light">',
    ])
})

test('본문은 body 안에 그리고 클래스를 나눠 받는다', () => {
    expect(
        renderToStaticMarkup(
            <SiteDocument lang='ko' className='font-mono' bodyClassName='flex'>
                <main>본문</main>
            </SiteDocument>,
        ),
    ).toEndWith(' class="font-mono"><head></head><body class="flex"><main>본문</main></body></html>')
})

import { type BrowserContext, chromium } from 'playwright-core'

const SETTLE_MS = 1000
const RESOURCE_ERROR = 'Failed to load resource'
const PRELOAD_WARNING = 'was preloaded using link preload but not used'
const HTTP_ERROR = 400

const [baseUrl, ...targets] = Bun.argv.slice(2)
if (baseUrl === undefined || targets.length === 0) {
    console.error('사용법: bun check-pages.ts http://localhost:3000 trip/ trip/ja/nope')
    process.exit(1)
}

const toUrl = (target: string) => {
    const [site] = target.split('/', 1)
    const url = new URL(target.slice(site.length) || '/', baseUrl)
    url.hostname = `${site}.localhost`
    return url.href
}

const checkPage = async (context: BrowserContext, target: string) => {
    const page = await context.newPage()
    const url = toUrl(target)
    const problems: string[] = []

    page.on('pageerror', (error) => problems.push(String(error)))
    page.on('console', (message) => {
        const text = message.text()
        if (['error', 'warning'].includes(message.type()) && !text.startsWith(RESOURCE_ERROR) && !text.includes(PRELOAD_WARNING)) problems.push(text)
    })
    page.on('response', (response) => {
        if (response.status() >= HTTP_ERROR && response.request().resourceType() !== 'document')
            problems.push(`${response.status()} ${response.url()}`)
    })

    const response = await page.goto(url, { waitUntil: 'load' })
    await page.waitForTimeout(SETTLE_MS)
    const { heading, lang, path, title } = await page.evaluate(() => ({
        heading: document.querySelector('h1')?.textContent ?? '',
        lang: document.documentElement.lang,
        path: `${location.pathname}${location.search}`,
        title: document.title,
    }))
    await page.close()

    console.log([target, response?.status(), path, lang, title, heading].join(' | '))
    problems.forEach((problem) => console.log(`    ${problem}`))
    return problems.length
}

const browser = await chromium.launch({ channel: 'chrome' })
const counts: number[] = []
for (const target of targets) {
    const context = await browser.newContext({ locale: 'ko-KR' })
    counts.push(await checkPage(context, target))
    await context.close()
}
await browser.close()

const total = counts.reduce((sum, count) => sum + count, 0)
console.log(total === 0 ? '문제 없음' : `문제 ${total}건`)
process.exit(total === 0 ? 0 : 1)

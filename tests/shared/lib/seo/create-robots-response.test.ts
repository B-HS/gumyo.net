import { expect, test } from 'bun:test'
import { AI_TRAINING_CRAWLERS } from '@shared/lib/seo/ai-training-crawler.constant'
import { createRobotsResponse } from '@shared/lib/seo/create-robots-response'

test('규칙마다 묶고 끝에 Host 와 Sitemap 을 적는다', async () => {
    const response = createRobotsResponse({
        rules: [
            { userAgent: ['a', 'b'], allow: ['/', '/x'], disallow: '/y' },
            { userAgent: 'c', disallow: ['/'], crawlDelay: 10 },
        ],
        host: 'example.test',
        sitemap: 'https://example.test/sitemap.xml',
    })

    expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8')
    expect(await response.text()).toBe(
        [
            'User-Agent: a',
            'User-Agent: b',
            'Allow: /',
            'Allow: /x',
            'Disallow: /y',
            '',
            'User-Agent: c',
            'Disallow: /',
            'Crawl-delay: 10',
            '',
            'Host: example.test',
            'Sitemap: https://example.test/sitemap.xml',
            '',
        ].join('\n'),
    )
})

test('AI 학습용 크롤러는 공통 규칙에 60초 간격을 더해 받는다', async () => {
    expect(await createRobotsResponse({ rules: { allow: '/', disallow: ['/a', '/b'] } }).text()).toBe(
        [
            'User-Agent: *',
            'Allow: /',
            'Disallow: /a',
            'Disallow: /b',
            '',
            ...AI_TRAINING_CRAWLERS.map((name) => `User-Agent: ${name}`),
            'Allow: /',
            'Disallow: /a',
            'Disallow: /b',
            'Crawl-delay: 60',
            '',
        ].join('\n'),
    )
})

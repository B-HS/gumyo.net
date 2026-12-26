import { expect, test } from 'bun:test'
import { AI_TRAINING_CRAWLERS, AI_TRAINING_TOKENS } from '@shared/lib/seo/ai-training-crawler.constant'
import { createRobotsResponse } from '@shared/lib/seo/create-robots-response'

const AI_TRAINING_GROUP = [...[...AI_TRAINING_CRAWLERS, ...AI_TRAINING_TOKENS].map((name) => `User-Agent: ${name}`), 'Disallow: /', '']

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
            ...AI_TRAINING_GROUP,
            'Host: example.test',
            'Sitemap: https://example.test/sitemap.xml',
            '',
        ].join('\n'),
    )
})

test('적지 않은 항목은 줄을 만들지 않는다', async () => {
    expect(await createRobotsResponse({ rules: { disallow: '/' } }).text()).toBe(
        ['User-Agent: *', 'Disallow: /', '', ...AI_TRAINING_GROUP].join('\n'),
    )
})

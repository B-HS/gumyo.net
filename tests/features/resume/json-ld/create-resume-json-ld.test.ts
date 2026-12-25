import { expect, test } from 'bun:test'
import { createWebResume } from '@tests/support/create-web-resume'
import { createResumeJsonLd } from '@features/resume/json-ld/create-resume-json-ld'

const ORIGIN = 'https://resume.gumyo.net'
const UPDATED_AT = '2026-12-25T00:30:00.000Z'

const resume = {
    webResume: createWebResume({
        seo: {
            title: { ko: '이력서', en: 'Resume', jp: '履歴書' },
            description: { ko: '설명', en: 'Description', jp: '説明' },
        },
    }),
    updatedAt: UPDATED_AT,
}

test.each([
    ['ko', 'ko', '이력서', '설명'],
    ['en', 'en', 'Resume', 'Description'],
    ['jp', 'ja', '履歴書', '説明'],
] as const)('%s 화면의 구조화 데이터가 옛 앱과 같다', (lang, inLanguage, name, description) => {
    const url = `${ORIGIN}/${lang}`

    expect(createResumeJsonLd(resume, lang, ORIGIN)).toStrictEqual([
        {
            '@type': 'WebSite',
            '@id': `${ORIGIN}/#website`,
            'url': ORIGIN,
            'name': 'Hyunseok Byun Resume',
            'alternateName': ['변현석 이력서', 'Hyunseok Byun Resume'],
            'inLanguage': ['ko', 'en', 'ja'],
        },
        {
            '@type': 'ProfilePage',
            '@id': `${url}#profile-page`,
            url,
            name,
            description,
            inLanguage,
            'dateModified': UPDATED_AT,
            'isPartOf': { '@id': `${ORIGIN}/#website` },
            'mainEntity': {
                '@type': 'Person',
                '@id': `${ORIGIN}/#person`,
                'name': 'Hyunseok Byun',
                'alternateName': ['변현석', 'ビョン・ヒョンソク'],
                url,
                'email': 'mailto:user@example.com',
                'jobTitle': ['Frontend Engineer', 'AI Engineer'],
                'address': { '@type': 'PostalAddress', 'addressLocality': 'Seoul', 'addressCountry': 'KR' },
                'sameAs': ['https://github.com/B-HS', 'https://blog.gumyo.net'],
                'knowsAbout': [
                    'Next.js',
                    'React',
                    'Vue',
                    'TypeScript',
                    'Spring Boot',
                    'Hono',
                    'Design Systems',
                    'Web Performance',
                    'AWS',
                    'Cloudflare',
                ],
                'alumniOf': [
                    { '@type': 'CollegeOrUniversity', 'name': 'Korea Cyber University' },
                    { '@type': 'CollegeOrUniversity', 'name': 'Masan University' },
                ],
            },
        },
    ])
})

import { describe, expect, test } from 'bun:test'
import { createWebResume } from '@tests/support/create-web-resume'
import { setUpFakeHub, TIMESTAMP } from '@tests/support/fake-hub'

const { default: ResumePage, generateMetadata } = await import('@app/sites/resume/[lang]/page')

const LANGUAGES = [
    { lang: 'ko', title: '이력서', locale: 'ko_KR', alternateLocale: ['ja_JP', 'en_US'] },
    { lang: 'en', title: 'Resume', locale: 'en_US', alternateLocale: ['ko_KR', 'ja_JP'] },
    { lang: 'jp', title: '履歴書', locale: 'ja_JP', alternateLocale: ['ko_KR', 'en_US'] },
]

const hub = setUpFakeHub()

const createProps = (lang: string) => ({ params: Promise.resolve({ lang }), searchParams: Promise.resolve({}) })

const answerResume = () => {
    const title = { ko: '이력서', en: 'Resume', jp: '履歴書' }
    hub.answer({ webResume: createWebResume({ seo: { title, description: title } }), updatedAt: TIMESTAMP })
}

describe('메타데이터', () => {
    test.each(LANGUAGES)('$lang 의 제목, 주소, 공유 그림을 낸다', async ({ lang, title, locale, alternateLocale }) => {
        answerResume()

        const url = `https://resume.gumyo.net/${lang}`

        expect(await generateMetadata(createProps(lang))).toMatchObject({
            title: { absolute: title },
            description: title,
            alternates: {
                canonical: url,
                languages: {
                    'ko': 'https://resume.gumyo.net/ko',
                    'en': 'https://resume.gumyo.net/en',
                    'ja': 'https://resume.gumyo.net/jp',
                    'x-default': 'https://resume.gumyo.net/ko',
                },
            },
            twitter: { card: 'summary_large_image', title },
            openGraph: {
                type: 'profile',
                firstName: 'Hyunseok',
                lastName: 'Byun',
                username: 'B-HS',
                url,
                locale,
                alternateLocale,
                images: [{ url: `/og/${lang}`, width: 1200, height: 630, alt: 'Hyunseok Byun, Frontend Engineer resume', type: 'image/png' }],
            },
        })
    })
})

test.each(['xx', 'ja', 'toString'])('모르는 언어 %s 는 hub 를 부르지 않고 404 다', async (lang) => {
    answerResume()

    expect(await generateMetadata(createProps(lang))).toEqual({})
    await expect(ResumePage(createProps(lang))).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' })
    expect(hub.requests).toEqual([])
})

test('hub 가 답하지 않으면 제목은 사이트 이름을 쓰고 화면이 오류를 던져 오류 화면으로 넘긴다', async () => {
    hub.disconnect()

    expect(await generateMetadata(createProps('ko'))).toEqual({})

    await expect(ResumePage(createProps('ko'))).rejects.toThrow()
})

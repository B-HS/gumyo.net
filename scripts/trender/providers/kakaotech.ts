import { extractNuxtBody } from '@scripts/trender/html'
import { createArticleProvider } from '@scripts/trender/provider-factory'

export const createKakaoProvider = () =>
    createArticleProvider({
        id: 'kakaotech',
        name: 'KakaoTech',
        lang: 'ko',
        feedUrl: 'https://tech.kakao.com/feed',
        extractBody: extractNuxtBody,
    })

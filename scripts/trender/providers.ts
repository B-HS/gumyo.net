import type { Provider } from '@scripts/trender/provider.type'
import { createFeedProvider, createSelectorProvider } from '@scripts/trender/provider-factory'
import { createKakaoProvider } from '@scripts/trender/providers/kakaotech'
import { createQiitaProvider } from '@scripts/trender/providers/qiita'
import { createZennProvider } from '@scripts/trender/providers/zenn'

/** Lists every source of the collector. Each id is the `provider_key` that the hub knows. */
export const PROVIDERS: readonly Provider[] = [
    createZennProvider('ai'),
    createZennProvider('llm'),
    createQiitaProvider('ai'),
    createQiitaProvider('llm'),
    createSelectorProvider({
        id: 'geeknews',
        name: 'GeekNews',
        lang: 'ko',
        feedUrl: 'https://news.hada.io/rss/news',
        selectors: ['#topic_contents', '[itemprop="articleBody"]'],
    }),
    createSelectorProvider({
        id: 'aitimes',
        name: 'AI타임스',
        lang: 'ko',
        feedUrl: 'https://www.aitimes.com/rss/allArticle.xml',
        selectors: ['#article-view-content-div'],
    }),
    createFeedProvider({ id: 'yozm', name: '요즘IT', lang: 'ko', feedUrl: 'https://yozm.wishket.com/magazine/feed/' }),
    createFeedProvider({ id: 'naver-d2', name: 'Naver D2', lang: 'ko', feedUrl: 'https://d2.naver.com/d2.atom' }),
    createKakaoProvider(),

    createSelectorProvider({
        id: 'itmedia',
        name: 'ITmedia AI+',
        lang: 'ja',
        feedUrl: 'https://rss.itmedia.co.jp/rss/2.0/aiplus.xml',
        selectors: ['#cmsBody', '.l-block__main', '#ArticleText', '.inner'],
    }),
    createSelectorProvider({
        id: 'publickey',
        name: 'Publickey',
        lang: 'ja',
        feedUrl: 'https://www.publickey1.jp/atom.xml',
        selectors: ['div.entrybody', '#maincol'],
    }),
    createSelectorProvider({
        id: 'hatena-it',
        name: 'はてブ 人気 IT',
        lang: 'ja',
        feedUrl: 'https://b.hatena.ne.jp/hotentry/it.rss',
        selectors: ['article', 'main', '#main', '.entry-content'],
    }),

    createSelectorProvider({
        id: 'openai',
        name: 'OpenAI News',
        lang: 'en',
        feedUrl: 'https://openai.com/news/rss.xml',
        selectors: ['article', 'main'],
    }),
    createFeedProvider({
        id: 'anthropic',
        name: 'Anthropic',
        lang: 'en',
        feedUrl: 'https://raw.githubusercontent.com/tim-hilde/anthropic-rss/main/docs/rss.xml',
    }),
    createSelectorProvider({
        id: 'huggingface',
        name: 'HuggingFace',
        lang: 'en',
        feedUrl: 'https://huggingface.co/blog/feed.xml',
        selectors: ['div.blog-content'],
    }),
    createSelectorProvider({
        id: 'deepmind',
        name: 'DeepMind',
        lang: 'en',
        feedUrl: 'https://deepmind.google/blog/rss.xml',
        selectors: ['div.rich-text'],
    }),
    createSelectorProvider({
        id: 'google-research',
        name: 'Google Research',
        lang: 'en',
        feedUrl: 'https://research.google/blog/rss/',
        selectors: ['div.rich-text'],
    }),
    createFeedProvider({ id: 'simon-willison', name: 'Simon Willison', lang: 'en', feedUrl: 'https://simonwillison.net/atom/everything/' }),
    createFeedProvider({ id: 'raschka', name: 'Ahead of AI', lang: 'en', feedUrl: 'https://magazine.sebastianraschka.com/feed' }),
    createFeedProvider({ id: 'marktechpost', name: 'MarkTechPost', lang: 'en', feedUrl: 'https://www.marktechpost.com/feed/' }),
]

import { VENDOR_LABEL, type Vendor } from '@shared/trender/constants/vendor'

const WWW_PREFIX = /^www\./

const TOPIC_PLATFORMS = [
    { prefix: 'qiita:', host: 'qiita.com', label: 'Qiita' },
    { prefix: 'zenn:', host: 'zenn.dev', label: 'Zenn' },
]

const HOST_LABEL = new Map([
    ['rss.itmedia.co.jp', 'ITmedia'],
    ['itmedia.co.jp', 'ITmedia'],
    ['news.hada.io', 'GeekNews'],
    ['aitimes.com', 'AI타임스'],
    ['yozm.wishket.com', '요즘IT'],
    ['d2.naver.com', 'Naver D2'],
    ['tech.kakao.com', 'KakaoTech'],
    ['openai.com', 'OpenAI'],
    ['raw.githubusercontent.com', 'Anthropic'],
    ['huggingface.co', 'HuggingFace'],
    ['deepmind.google', 'DeepMind'],
    ['research.google', 'Google Research'],
    ['simonwillison.net', 'Simon Willison'],
    ['magazine.sebastianraschka.com', 'Ahead of AI'],
    ['marktechpost.com', 'MarkTechPost'],
    ['publickey1.jp', 'Publickey'],
    ['b.hatena.ne.jp', 'はてブ'],
])

const findTopicPlatform = (sourceValue: string) =>
    TOPIC_PLATFORMS.find(({ prefix, host }) => sourceValue.startsWith(prefix) || sourceValue.includes(host))

/** Gives the host without `www.`. A value that is not a URL stays as written. */
export const getHostname = (url: string) => (URL.canParse(url) ? new URL(url).hostname.replace(WWW_PREFIX, '') : url)

/** Names the publisher. Sources of the same publisher share one name, so it is the key for grouping them. */
export const sourceLabel = (sourceValue: string) => {
    const platform = findTopicPlatform(sourceValue)
    if (platform) return platform.label

    const host = getHostname(sourceValue)
    return HOST_LABEL.get(host) ?? host
}

/** Names the publisher and, for Qiita and Zenn, the topic. */
export const sourceBadges = (sourceValue: string) => {
    const platform = findTopicPlatform(sourceValue)
    const topic = platform && sourceValue.startsWith(platform.prefix) ? sourceValue.split(':').at(-1) : undefined
    return topic ? [sourceLabel(sourceValue), topic.toUpperCase()] : [sourceLabel(sourceValue)]
}

/** Lists the company first and the publisher next. A publisher named like the company is listed once. */
export const getSourceNames = ({ vendor, sourceValue }: { vendor: Vendor | null; sourceValue: string }) => {
    const publisher = sourceBadges(sourceValue).join(' ')
    return vendor === null ? [publisher] : [...new Set([VENDOR_LABEL[vendor], publisher])]
}

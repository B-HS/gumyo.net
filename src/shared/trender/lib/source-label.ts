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
    ['hyun-hub', 'HYUN-HUB'],
    ['discuss.pytorch.kr', 'PyTorch KR'],
    ['hugging-face-krew.github.io', 'Hugging Face KREW'],
    ['itworld.co.kr', 'ITWorld Korea'],
    ['blogs.nvidia.co.kr', 'NVIDIA'],
    ['aws.amazon.com', 'AWS'],
    ['tech-blog.abeja.asia', 'ABEJA'],
    ['sakana.ai', 'Sakana AI'],
    ['tech.algomatic.jp', 'Algomatic'],
    ['ai.watch.impress.co.jp', 'AI Watch'],
    ['developers.freee.co.jp', 'freee'],
    ['techblog.lycorp.co.jp', 'LINEヤフー'],
    ['engineers.ntt.com', 'NTT docomo Business'],
    ['tech.layerx.co.jp', 'LayerX'],
    ['techblog.zozo.com', 'ZOZO'],
    ['hnrss.org', 'Hacker News'],
    ['latent.space', 'Latent Space'],
    ['thezvi.substack.com', 'Zvi Mowshowitz'],
    ['langchain.com', 'LangChain'],
    ['vllm.ai', 'vLLM'],
    ['interconnects.ai', 'Interconnects'],
    ['the-decoder.com', 'The Decoder'],
    ['techcrunch.com', 'TechCrunch'],
    ['arstechnica.com', 'Ars Technica'],
    ['technologyreview.com', 'MIT Technology Review'],
    ['blog.cloudflare.com', 'Cloudflare'],
    ['github.blog', 'GitHub'],
    ['metr.org', 'METR'],
    ['bair.berkeley.edu', 'BAIR'],
    ['mistral.ai', 'Mistral AI'],
    ['pytorch.org', 'PyTorch'],
    ['blog.google', 'Google'],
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

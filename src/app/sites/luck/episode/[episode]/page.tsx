import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getLottoResult, getRecentResults } from '@entities/luck/lotto'
import { createMissingResultMetadata } from '@features/luck/missing-result/create-missing-result-metadata'
import { createResultMetadata } from '@features/luck/result-metadata/create-result-metadata'
import { getLatestEpisode } from '@shared/luck/lib/episode-schedule'
import { parseEpisode } from '@shared/luck/lib/parse-episode'
import { ResultPage } from '@widgets/luck/result-page/result-page'

type EpisodePageProps = { params: Promise<{ episode: string }> }

export const dynamic = 'force-dynamic'

export const generateMetadata = async ({ params }: EpisodePageProps): Promise<Metadata> => {
    const episode = parseEpisode((await params).episode)
    if (episode === null) return {}

    const result = await getLottoResult(episode)
    return result === null ? createMissingResultMetadata(episode) : createResultMetadata(result)
}

const EpisodePage = async ({ params }: EpisodePageProps) => {
    const episode = parseEpisode((await params).episode)
    if (episode === null) redirect('/')

    const result = await getLottoResult(episode)
    if (result === null) notFound()

    return <ResultPage result={result} recentResults={await getRecentResults(episode)} latestEpisode={getLatestEpisode()} />
}

export default EpisodePage

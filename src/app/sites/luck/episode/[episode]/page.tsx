import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getEpisodeDraws } from '@entities/luck/lotto'
import { createMissingResultMetadata } from '@features/luck/missing-result/create-missing-result-metadata'
import { createResultMetadata } from '@features/luck/result-metadata/create-result-metadata'
import { parseEpisode } from '@shared/luck/lib/parse-episode'
import { ResultPage } from '@widgets/luck/result-page/result-page'

type EpisodePageProps = { params: Promise<{ episode: string }> }

export const dynamic = 'force-dynamic'

export const generateMetadata = async ({ params }: EpisodePageProps): Promise<Metadata> => {
    const episode = parseEpisode((await params).episode)
    if (episode === null) return {}

    const { result } = await getEpisodeDraws(episode)
    return result === null ? createMissingResultMetadata(episode) : createResultMetadata(result)
}

const EpisodePage = async ({ params }: EpisodePageProps) => {
    const episode = parseEpisode((await params).episode)
    if (episode === null) redirect('/')

    const { latestEpisode, result, recentResults } = await getEpisodeDraws(episode)
    if (result === null) notFound()

    return <ResultPage result={result} recentResults={recentResults} latestEpisode={latestEpisode} />
}

export default EpisodePage

import type { Metadata } from 'next'
import { getNewestResult, getRecentResults } from '@entities/luck/lotto'
import { MissingResult } from '@features/luck/missing-result/missing-result'
import { createResultMetadata } from '@features/luck/result-metadata/create-result-metadata'
import { ResultPage } from '@widgets/luck/result-page/result-page'
import { LuckHeader } from '@widgets/luck/site-header/site-header'

export const dynamic = 'force-dynamic'

export const generateMetadata = async (): Promise<Metadata> => {
    const { result } = await getNewestResult()
    return result === null ? {} : createResultMetadata(result)
}

const HomePage = async () => {
    const { latestEpisode, result } = await getNewestResult()

    if (result === null) {
        return (
            <>
                <LuckHeader />
                <main className='flex flex-1 flex-col'>
                    <MissingResult episode={latestEpisode} />
                </main>
            </>
        )
    }

    return <ResultPage result={result} recentResults={await getRecentResults(result.episodeId)} latestEpisode={latestEpisode} />
}

export default HomePage

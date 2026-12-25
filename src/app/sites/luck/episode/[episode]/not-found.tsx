import type { Metadata } from 'next'
import { createMissingResultMetadata } from '@features/luck/missing-result/create-missing-result-metadata'
import { MissingEpisodeNotice } from '@features/luck/missing-result/missing-episode-notice'
import { parseEpisode } from '@shared/luck/lib/parse-episode'
import { LuckHeader } from '@widgets/luck/site-header/site-header'

export const generateMetadata = async ({ params }: { params: Promise<{ episode: string }> }): Promise<Metadata> => {
    const episode = parseEpisode((await params).episode)
    return episode === null ? {} : createMissingResultMetadata(episode)
}

const MissingEpisodePage = () => (
    <>
        <LuckHeader />
        <main className='flex flex-1 flex-col'>
            <MissingEpisodeNotice />
        </main>
    </>
)

export default MissingEpisodePage

export const FRESH_CACHE_HEADER = 'public, max-age=0, s-maxage=300, stale-while-revalidate=60'
export const OG_CACHE_HEADER = 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
const PAST_CACHE_HEADER = 'public, max-age=86400, s-maxage=604800'

export const getCacheHeader = (episode: number, latestEpisode: number) => (episode < latestEpisode ? PAST_CACHE_HEADER : FRESH_CACHE_HEADER)

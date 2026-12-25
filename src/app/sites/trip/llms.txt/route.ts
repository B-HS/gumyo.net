import { unstable_cache } from 'next/cache'
import { connection } from 'next/server'
import { findRecentPublicTrips } from '@entities/trip/trip/trip-explore.repository'
import { getSiteConfig } from '@shared/constants/site'
import { createLlmsTxtResponse } from '@shared/lib/seo/create-llms-txt-response'
import { getSiteOrigin } from '@shared/server/site-origin'
import { BOARDS_PATH, DEVELOPERS_PATH, EXPLORE_PATH, HOME_PATH } from '@shared/trip/constants/route'
import { SITE_DESCRIPTION_EN } from '@shared/trip/constants/site'

const RECENT_TRIP_LIMIT = 20
const REVALIDATE_SECONDS = 3600
const DETAILS = 'Trip is a travel notebook for date-based itineraries, transportation, lodging, booking checklists, and public trip sharing.'

const PUBLIC_PAGES = [
    { label: 'Home', path: HOME_PATH, description: 'Product overview and public community highlights.' },
    { label: 'Explore', path: EXPLORE_PATH, description: 'Public travel itineraries.' },
    { label: 'Boards', path: BOARDS_PATH, description: 'Public community boards and discussions.' },
    { label: 'Developer docs', path: DEVELOPERS_PATH, description: 'Public owner-scoped API guide and OpenAPI specification link.' },
    { label: 'Sitemap', path: '/sitemap.xml', description: 'Complete crawlable URL index with locale alternates.' },
]

const getRecentTrips = unstable_cache(() => findRecentPublicTrips(RECENT_TRIP_LIMIT), ['trip', 'llms', 'recent-trips'], {
    revalidate: REVALIDATE_SECONDS,
})

const readRecentTrips = async () => {
    try {
        return await getRecentTrips()
    } catch {
        return []
    }
}

export const GET = async () => {
    await connection()

    const trips = await readRecentTrips()
    const origin = getSiteOrigin('trip')

    return createLlmsTxtResponse({
        title: getSiteConfig('trip').name,
        summary: SITE_DESCRIPTION_EN,
        details: DETAILS,
        sections: [
            {
                heading: 'Public pages',
                links: PUBLIC_PAGES.map(({ label, path, description }) => ({ label, href: `${origin}${path}`, description })),
            },
            {
                heading: 'Recent public trips',
                links: trips.map(({ title, shareSlug, destination, startDate, endDate }) => ({
                    label: title,
                    href: `${origin}/s/${encodeURIComponent(shareSlug)}`,
                    description: `${destination} (${startDate} to ${endDate}).`,
                })),
            },
        ],
    })
}

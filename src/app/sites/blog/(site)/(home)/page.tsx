import { connection } from 'next/server'
import { getSiteSettings } from '@entities/site-settings/site-settings'
import { buildHomeJsonLd } from '@features/blog/json-ld/home-json-ld'
import { buildHomeMetadata } from '@features/blog/seo/home-metadata'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { HomeView } from '@widgets/blog/home/home-view'
import { loadHome } from '@widgets/blog/home/load-home'

export const generateMetadata = async () => {
    await connection()

    return buildHomeMetadata(await getSiteSettings())
}

const HomePage = async () => {
    await connection()

    const [home, siteSettings] = await Promise.all([loadHome(), getSiteSettings()])

    return (
        <>
            <JsonLdScript graph={buildHomeJsonLd(home.recent.data, siteSettings)} />
            <HomeView home={home} tagline={siteSettings.profile.tagline} />
        </>
    )
}

export default HomePage

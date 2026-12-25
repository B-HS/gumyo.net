import type { FC } from 'react'
import { getSiteConfig, OWNER } from '@shared/constants/site'
import { SITE_DESCRIPTION } from '@shared/keyboard-studio/constants/site'
import { createWebApplicationNode } from '@shared/lib/seo/json-ld-nodes'
import { getSiteOrigin } from '@shared/server/site-origin'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { StudioLoader } from '@widgets/keyboard-studio/studio/studio-loader.client'

const JSON_LD_GRAPH = [
    createWebApplicationNode({
        url: getSiteOrigin('keyboard-studio'),
        name: getSiteConfig('keyboard-studio').name,
        description: SITE_DESCRIPTION,
        applicationCategory: 'DesignApplication',
        operatingSystem: 'Web browser',
        author: { '@type': 'Person', 'name': OWNER.name },
    }),
]

const HomePage: FC = () => (
    <>
        <JsonLdScript graph={JSON_LD_GRAPH} />
        <StudioLoader />
    </>
)

export default HomePage

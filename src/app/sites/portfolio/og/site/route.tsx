import { OgCard } from '@features/portfolio/og-card/og-card'
import { createOgImageResponse } from '@shared/lib/og/create-og-image-response'

export const GET = () => createOgImageResponse(<OgCard />)

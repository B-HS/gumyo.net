import { SITES } from '@shared/constants/site'
import { getSiteOrigin } from '@shared/server/site-origin'

export const getWebsiteReference = () => ({ url: getSiteOrigin('portfolio'), name: SITES.portfolio.name })

export const getOwnerReference = () => ({ '@id': `${getSiteOrigin('portfolio')}/#person` })

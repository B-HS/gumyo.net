import type { Metadata } from 'next'
import { SITES } from '@shared/constants/site'

export const createMissingResultMetadata = (episode: number): Metadata => ({ title: { absolute: `제 ${episode}회 - ${SITES.luck.name}` } })

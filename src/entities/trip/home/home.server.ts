import 'server-only'
import { communityHomeSchema, introHomeSchema } from '@entities/trip/home/home.schema'
import { readPublicTripApi, readTripAsViewer } from '@shared/trip/server/hub'

const HOME_PATH = '/home'

/** Reads the trips and posts that introduce the site to somebody who is not signed in. */
export const readIntroHome = () => readPublicTripApi(HOME_PATH, introHomeSchema)

/** Reads the community home of a signed-in visitor. The hub decides what this week and this month are, by the date in Korea. */
export const readCommunityHome = () => readTripAsViewer(HOME_PATH, communityHomeSchema)

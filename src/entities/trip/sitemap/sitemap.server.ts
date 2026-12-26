import 'server-only'
import { publicAddressesSchema } from '@entities/trip/sitemap/sitemap.schema'
import { SITEMAP_REVALIDATE_SECONDS } from '@shared/constants/sitemap'
import { readCachedTripApi } from '@shared/trip/server/hub'

/** Reads everything public that has an address of its own. The hub leaves out deleted posts and whatever belongs to banned users. */
export const readPublicAddresses = () => readCachedTripApi('/sitemap', publicAddressesSchema, { revalidate: SITEMAP_REVALIDATE_SECONDS })

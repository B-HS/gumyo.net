import type { User } from '@entities/gumyo/user/user.schema'

/**
 * Whether the ban still holds. The hub keeps `banned` on after `banExpires` has passed, until the user signs in again.
 * @param now - milliseconds. Pass `dataUpdatedAt` of the query, so that the server and the browser draw the same text
 */
export const isBanActive = ({ banned, banExpires }: Pick<User, 'banned' | 'banExpires'>, now: number) =>
    banned && (banExpires === null || Date.parse(banExpires) > now)

import type { Publication, PublicationSettings } from '@entities/memo/publication/publication.schema'
import { listWayUp, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { addDaysToDateOnly, fromDateOnly, toDateOnly } from '@shared/lib/date-only'

/** What a memo is published with as long as the user has not chosen anything. */
export const NEW_PUBLICATION = {
    slug: '',
    audience: 'anyone',
    expiresAt: null,
    includesChildren: true,
    isIndexed: false,
    allowsDuplicate: false,
    showsPath: true,
    theme: 'auto',
    title: null,
    description: null,
    imageFileId: null,
} as const satisfies PublicationSettings

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const SLUG_MIN_LENGTH = 3
export const SLUG_MAX_LENGTH = 80

/** Whether the hub takes an address of this form. It alone knows which ones are taken. */
export const isSlug = (value: string) => value.length >= SLUG_MIN_LENGTH && value.length <= SLUG_MAX_LENGTH && SLUG_PATTERN.test(value)

/** Turns what was typed into the form of an address. */
export const toSlug = (value: string) => value.toLowerCase().replaceAll(/[\s_]+/g, '-')

/** The last day on which a publication can be seen, in the time zone of the device. */
export const getLastDay = ({ expiresAt }: Pick<PublicationSettings, 'expiresAt'>) =>
    expiresAt === null ? null : toDateOnly(new Date(Date.parse(expiresAt) - 1))

/** The end of a day in the time zone of the device. */
export const createExpiry = (lastDay: string) => fromDateOnly(addDaysToDateOnly(lastDay, 1))?.toISOString() ?? null

export const hasEnded = ({ expiresAt }: Pick<PublicationSettings, 'expiresAt'>, now: number) => expiresAt !== null && Date.parse(expiresAt) <= now

/** The publication that shows a memo: its own, or that of the nearest memo or folder above it that includes what is below. */
export const findPublicationOf = (pages: MemoPageMap, page: MemoPage, publications: readonly Publication[]) => {
    const [own, ...above] = listWayUp(pages, page.id).map(({ id }) => publications.find(({ pageId }) => pageId === id))
    return own ?? above.find((publication) => publication?.includesChildren === true) ?? null
}

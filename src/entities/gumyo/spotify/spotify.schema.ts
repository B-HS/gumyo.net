import { z } from 'zod'
import { countSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { booleanParam, pageParam, textParam } from '@shared/gumyo/lib/list-query'

const httpUrlSchema = z.url({ protocol: /^https?$/ })
const ownerShape = { userId: z.string(), userEmail: z.string() }
const accountOwnerShape = { ...ownerShape, accountName: z.string() }

export const spotifyAccountSchema = z.object({
    id: entityIdSchema,
    spotifyUserId: z.string(),
    displayName: z.string().nullable(),
    email: z.string().nullable(),
    isActive: z.boolean(),
    isLinked: z.boolean(),
    keyCount: countSchema,
    widgetTokenCount: countSchema,
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
})

export const ownedSpotifyAccountSchema = spotifyAccountSchema.extend(ownerShape)

export const spotifyKeySchema = z.object({
    id: entityIdSchema,
    spotifyAccountId: entityIdSchema,
    name: z.string().nullable(),
    expiresAt: isoDateStringSchema.nullable(),
    lastUsedAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

export const ownedSpotifyKeySchema = spotifyKeySchema.extend(accountOwnerShape)

export const issuedSpotifyKeySchema = spotifyKeySchema
    .pick({ id: true, name: true, expiresAt: true, createdAt: true })
    .extend({ key: z.string().min(1) })

export const spotifyWidgetSchema = z.object({
    id: entityIdSchema,
    spotifyAccountId: entityIdSchema,
    name: z.string().nullable(),
    isActive: z.boolean(),
    createdAt: isoDateStringSchema,
})

export const ownedSpotifyWidgetSchema = spotifyWidgetSchema.extend({ ...accountOwnerShape, updatedAt: isoDateStringSchema })

export const issuedSpotifyWidgetSchema = spotifyWidgetSchema.pick({ id: true, name: true, createdAt: true }).extend({
    token: z.string().min(1),
    urls: z.object({ image: httpUrlSchema, widget: httpUrlSchema, data: httpUrlSchema }),
})

export const nowPlayingSchema = z.object({
    isPlaying: z.boolean(),
    track: z
        .object({
            name: z.string(),
            artist: z.string(),
            album: z.string(),
            albumArt: httpUrlSchema.nullable().catch(null),
            externalUrl: httpUrlSchema.nullable().catch(null),
            durationMs: countSchema,
            progressMs: countSchema.nullable(),
        })
        .nullable(),
    lastPlayedAt: z.string().nullable(),
})

const accountIdParam = z.coerce.number().pipe(z.int32().positive()).optional().catch(undefined)

export const spotifyAccountListQuerySchema = z.object({ q: textParam, userId: textParam, isActive: booleanParam, page: pageParam })
export const spotifyKeyListQuerySchema = z.object({ q: textParam, userId: textParam, accountId: accountIdParam, page: pageParam })
export const spotifyWidgetListQuerySchema = spotifyKeyListQuerySchema.extend({ isActive: booleanParam })

export type SpotifyAccount = z.infer<typeof spotifyAccountSchema>
export type OwnedSpotifyAccount = z.infer<typeof ownedSpotifyAccountSchema>
export type SpotifyAccountChanges = Partial<Pick<SpotifyAccount, 'displayName' | 'isActive'>>
export type SpotifyKey = z.infer<typeof spotifyKeySchema>
export type OwnedSpotifyKey = z.infer<typeof ownedSpotifyKeySchema>
export type IssuedSpotifyKey = z.infer<typeof issuedSpotifyKeySchema>
export type SpotifyWidget = z.infer<typeof spotifyWidgetSchema>
export type OwnedSpotifyWidget = z.infer<typeof ownedSpotifyWidgetSchema>
export type IssuedSpotifyWidget = z.infer<typeof issuedSpotifyWidgetSchema>
export type SpotifyWidgetInput = { spotifyAccountId: number; name?: string }
export type SpotifyKeyInput = SpotifyWidgetInput & { expiresInDays?: number }
export type NowPlaying = z.infer<typeof nowPlayingSchema>
export type SpotifyAccountListQuery = z.infer<typeof spotifyAccountListQuerySchema>
export type SpotifyKeyListQuery = z.infer<typeof spotifyKeyListQuerySchema>
export type SpotifyWidgetListQuery = z.infer<typeof spotifyWidgetListQuerySchema>

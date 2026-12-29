import { z } from 'zod'
import { isoDateStringSchema } from '@shared/api/api-envelope'

/** Each of them may do what those before it may. */
export const MEMO_ROLES = ['none', 'viewer', 'commenter', 'content_editor', 'editor', 'manager', 'owner'] as const

/** What others can be given. */
export const GRANTED_ROLES = ['viewer', 'commenter', 'content_editor', 'editor', 'manager'] as const

const roleSchema = z.enum(MEMO_ROLES)

export const memoPersonSchema = z.object({ id: z.string(), name: z.string(), image: z.string().nullable() })

/** Whose page it is, and what the user may do with it. */
export const memoShareSchema = z.object({ spaceId: z.string(), owner: memoPersonSchema, role: roleSchema })

const memberSchema = memoPersonSchema.extend({
    /** Only for those who may invite. */
    email: z.string().nullish(),
    role: roleSchema,
    /** Where this was granted, if the user may see that page. */
    pageId: z.string().nullable(),
    pageTitle: z.string().nullable(),
    /** It was granted above, where it has to be changed as well. */
    isInherited: z.boolean(),
})

const inviteSchema = z.object({
    id: z.string(),
    /** Everybody who has the link may come when this is missing. */
    email: z.string().nullable(),
    role: roleSchema,
    expiresAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

const accessRequestSchema = z.object({
    id: z.string(),
    person: memoPersonSchema,
    email: z.string(),
    role: roleSchema,
    message: z.string().nullable(),
    createdAt: isoDateStringSchema,
})

export const memoAccessSchema = z.object({
    role: roleSchema,
    owner: memoPersonSchema,
    /** What is granted above the page counts for it as well. */
    inherits: z.boolean(),
    members: z.array(memberSchema),
    /** Those that nobody has accepted yet, and those who have asked. Only for those who may invite. */
    invites: z.array(inviteSchema),
    requests: z.array(accessRequestSchema),
})

/** The hub tells the token only once. */
export const newInviteSchema = inviteSchema.extend({ token: z.string() })

export const receivedInviteSchema = z.object({
    id: z.string(),
    title: z.string(),
    kind: z.string(),
    role: roleSchema,
    from: memoPersonSchema,
    expiresAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

export const acceptedInviteSchema = z.object({ pageId: z.string(), role: roleSchema })

/** What has changed in the space of somebody who shares pages with the user. */
export const receivedSpaceSchema = z.object({
    spaceId: z.string(),
    owner: memoPersonSchema,
    /** What this device has of the space is replaced, because the user may see something else now. */
    isReset: z.boolean(),
    roles: z.record(z.string(), roleSchema),
    /** Pages that are in the trash of their owner now. */
    removed: z.array(z.string()).default([]),
})

export type MemoRole = z.infer<typeof roleSchema>
export type GrantedRole = (typeof GRANTED_ROLES)[number]
export type MemoPerson = z.infer<typeof memoPersonSchema>
export type MemoShare = z.infer<typeof memoShareSchema>
export type MemoMember = z.infer<typeof memberSchema>
export type MemoInvite = z.infer<typeof inviteSchema>
export type MemoAccessRequest = z.infer<typeof accessRequestSchema>
export type MemoAccess = z.infer<typeof memoAccessSchema>
export type NewInvite = z.infer<typeof newInviteSchema>
export type ReceivedInvite = z.infer<typeof receivedInviteSchema>

import { relations } from 'drizzle-orm'
import { boolean, index, int, mysqlEnum, text, timestamp, uniqueIndex, varchar, type AnyMySqlColumn } from 'drizzle-orm/mysql-core'
import { LEGAL_DOCUMENTS } from '@shared/trip/constants/legal'
import { USER_ROLE } from '@shared/constants/auth'
import { USER_ROLE_MAX_LENGTH } from '@shared/trip/constants/auth'
import { PROFILE_BANNER_URL_MAX_LENGTH, PROFILE_BIO_MAX_LENGTH } from '@shared/trip/constants/community'
import { UPLOAD_KINDS } from '@shared/trip/constants/upload'
import { tripTable } from '@shared/trip/server/db/table'

export const user = tripTable('user', {
    id: varchar('id', { length: 36 }).primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    emailVerified: boolean('email_verified').default(false).notNull(),
    username: varchar('username', { length: 255 }).unique(),
    displayUsername: text('display_username'),
    image: text('image'),
    role: varchar('role', { length: USER_ROLE_MAX_LENGTH }).default(USER_ROLE.USER).notNull(),
    banned: boolean('banned').default(false).notNull(),
    banReason: text('ban_reason'),
    banExpires: timestamp('ban_expires', { fsp: 3 }),
    bio: varchar('bio', { length: PROFILE_BIO_MAX_LENGTH }),
    bannerUrl: varchar('banner_url', { length: PROFILE_BANNER_URL_MAX_LENGTH }),
    bannerUploadId: varchar('banner_upload_id', { length: 36 }).references((): AnyMySqlColumn => tripUpload.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { fsp: 3 })
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
})

export const tripUpload = tripTable(
    'upload',
    {
        id: varchar('id', { length: 36 })
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        ownerId: varchar('owner_id', { length: 36 })
            .notNull()
            .references(() => user.id, { onDelete: 'cascade' }),
        kind: mysqlEnum('kind', UPLOAD_KINDS).notNull(),
        key: varchar('key', { length: 300 }).notNull(),
        url: varchar('url', { length: 500 }).notNull(),
        mime: varchar('mime', { length: 80 }).notNull(),
        size: int('size').notNull(),
        createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
    },
    (table) => [index('upload_owner_id_idx').on(table.ownerId)],
)

export const session = tripTable(
    'session',
    {
        id: varchar('id', { length: 36 }).primaryKey(),
        expiresAt: timestamp('expires_at', { fsp: 3 }).notNull(),
        token: varchar('token', { length: 255 }).notNull().unique(),
        createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
        updatedAt: timestamp('updated_at', { fsp: 3 })
            .$onUpdate(() => new Date())
            .notNull(),
        ipAddress: text('ip_address'),
        userAgent: text('user_agent'),
        impersonatedBy: varchar('impersonated_by', { length: 36 }),
        userId: varchar('user_id', { length: 36 })
            .notNull()
            .references(() => user.id, { onDelete: 'cascade' }),
    },
    (table) => [index('session_user_id_idx').on(table.userId)],
)

export const account = tripTable(
    'account',
    {
        id: varchar('id', { length: 36 }).primaryKey(),
        accountId: text('account_id').notNull(),
        providerId: text('provider_id').notNull(),
        userId: varchar('user_id', { length: 36 })
            .notNull()
            .references(() => user.id, { onDelete: 'cascade' }),
        accessToken: text('access_token'),
        refreshToken: text('refresh_token'),
        idToken: text('id_token'),
        accessTokenExpiresAt: timestamp('access_token_expires_at', { fsp: 3 }),
        refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { fsp: 3 }),
        scope: text('scope'),
        password: text('password'),
        createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
        updatedAt: timestamp('updated_at', { fsp: 3 })
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [index('account_user_id_idx').on(table.userId)],
)

export const verification = tripTable(
    'verification',
    {
        id: varchar('id', { length: 36 }).primaryKey(),
        identifier: varchar('identifier', { length: 255 }).notNull(),
        value: text('value').notNull(),
        expiresAt: timestamp('expires_at', { fsp: 3 }).notNull(),
        createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
        updatedAt: timestamp('updated_at', { fsp: 3 })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [index('verification_identifier_idx').on(table.identifier)],
)

export const userConsent = tripTable(
    'user_consent',
    {
        id: varchar('id', { length: 36 })
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        userId: varchar('user_id', { length: 36 })
            .notNull()
            .references(() => user.id, { onDelete: 'cascade' }),
        document: varchar('document', { length: 32 }).notNull().$type<(typeof LEGAL_DOCUMENTS)[number]>(),
        version: varchar('version', { length: 32 }).notNull(),
        acceptedAt: timestamp('accepted_at', { fsp: 3 }).defaultNow().notNull(),
    },
    (table) => [
        uniqueIndex('user_consent_user_document_version_idx').on(table.userId, table.document, table.version),
        index('user_consent_user_id_idx').on(table.userId),
    ],
)

export const userRelations = relations(user, ({ many }) => ({
    sessions: many(session),
    accounts: many(account),
    consents: many(userConsent),
}))

export const sessionRelations = relations(session, ({ one }) => ({
    user: one(user, { fields: [session.userId], references: [user.id] }),
}))

export const accountRelations = relations(account, ({ one }) => ({
    user: one(user, { fields: [account.userId], references: [user.id] }),
}))

export const userConsentRelations = relations(userConsent, ({ one }) => ({
    user: one(user, { fields: [userConsent.userId], references: [user.id] }),
}))

export const tripUploadRelations = relations(tripUpload, ({ one }) => ({
    owner: one(user, { fields: [tripUpload.ownerId], references: [user.id] }),
}))

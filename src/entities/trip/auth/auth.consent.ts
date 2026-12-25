import 'server-only'
import { eq } from 'drizzle-orm'
import { ApiError } from '@shared/api/api-error'
import { LEGAL_DOCUMENTS, type LegalDocument, PRIVACY_VERSION, TERMS_VERSION } from '@shared/trip/constants/legal'
import { getDb } from '@shared/trip/server/db/client'
import { user, userConsent } from '@shared/trip/server/db/schema/auth'

type ConsentVersions = Record<LegalDocument, string>

const CURRENT_VERSIONS: ConsentVersions = { terms: TERMS_VERSION, privacy: PRIVACY_VERSION }

export const validateConsentVersions = (versions: ConsentVersions) => {
    if (LEGAL_DOCUMENTS.every((document) => versions[document] === CURRENT_VERSIONS[document])) return
    throw new ApiError('VALIDATION_ERROR', 'auth.errors.CONSENT_VERSION_MISMATCH')
}

/**
 * Saves the consent of a new account. Does nothing for an unknown user, because better-auth answers a sign-up with a used email
 * with a made-up user, so that nobody can find out which emails have an account.
 */
export const recordUserConsents = async (userId: string, versions: ConsentVersions) => {
    validateConsentVersions(versions)
    const db = getDb()
    const [savedUser] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId)).limit(1)
    if (!savedUser) return

    const acceptedAt = new Date()
    await db
        .insert(userConsent)
        .values(LEGAL_DOCUMENTS.map((document) => ({ userId, document, version: versions[document], acceptedAt })))
        .onDuplicateKeyUpdate({ set: { acceptedAt } })
}

/**
 * Saves the consent to the current documents, which the login page asks for next to the social buttons. Every social sign-in calls it, so a consent that
 * could not be saved is saved the next time. A saved consent keeps its time.
 */
export const recordSocialConsents = async (userId: string) => {
    await getDb()
        .insert(userConsent)
        .values(LEGAL_DOCUMENTS.map((document) => ({ userId, document, version: CURRENT_VERSIONS[document] })))
        .onDuplicateKeyUpdate({ set: { userId } })
}

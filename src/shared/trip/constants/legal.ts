export const TERMS_VERSION = '2026-12-27'
export const PRIVACY_VERSION = '2026-12-27'

const LEGAL_DOCUMENTS = ['terms', 'privacy'] as const
export type LegalDocument = (typeof LEGAL_DOCUMENTS)[number]

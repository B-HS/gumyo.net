import { describe, expect, test } from 'bun:test'
import { AUTH_ERROR_KEYS } from '@entities/auth/auth-error'
import { ERROR_MESSAGE } from '@shared/trip/constants/error-message'
import { isMessageKey, MESSAGE_KEY_PREFIXES, translateMessage } from '@shared/trip/lib/message-key'
import en from '@shared/trip/messages/en.json'
import ja from '@shared/trip/messages/ja.json'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { getTranslations } = await import('next-intl/server')

const CATALOGS = [
    ['ko', ko],
    ['en', en],
    ['ja', ja],
] as const

const CODE_MESSAGE_KEYS = [
    'auth.errors.CONSENT_SAVE_FAILED',
    'auth.errors.CONSENT_VERSION_MISMATCH',
    'auth.errors.CREDENTIAL_ACCOUNT_NOT_FOUND',
    'auth.errors.EMAIL_NOT_VERIFIED',
    'auth.errors.FAILED_TO_CREATE_SESSION',
    'auth.errors.FAILED_TO_CREATE_USER',
    'auth.errors.INVALID_DISPLAY_USERNAME',
    'auth.errors.INVALID_EMAIL',
    'auth.errors.INVALID_EMAIL_OR_PASSWORD',
    'auth.errors.INVALID_PASSWORD',
    'auth.errors.INVALID_USER',
    'auth.errors.INVALID_USERNAME',
    'auth.errors.INVALID_USERNAME_OR_PASSWORD',
    'auth.errors.MISSING_FIELD',
    'auth.errors.PASSWORD_TOO_LONG',
    'auth.errors.PASSWORD_TOO_SHORT',
    'auth.errors.SESSION_EXPIRED',
    'auth.errors.USERNAME_IS_ALREADY_TAKEN',
    'auth.errors.USERNAME_IS_IMMUTABLE',
    'auth.errors.USERNAME_TOO_LONG',
    'auth.errors.USERNAME_TOO_SHORT',
    'auth.errors.USER_ALREADY_EXISTS',
    'auth.errors.USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
    'auth.errors.USER_NOT_FOUND',
    'auth.errors.VALIDATION_ERROR',
    'auth.errors.VERIFICATION_EMAIL_NOT_ENABLED',
    'auth.errors.fallback',
    'community.toast.accepted',
    'community.toast.blocked',
    'community.toast.commentCreated',
    'community.toast.commentDeleted',
    'community.toast.postCreated',
    'community.toast.postDeleted',
    'community.toast.postHidden',
    'community.toast.suspended',
    'community.toast.unsuspended',
    'community.toast.postUpdated',
    'community.toast.reportDismissed',
    'community.toast.reportSubmitted',
    'community.toast.unblocked',
    'error.aiConversationNotFound',
    'error.aiJobNotFound',
    'error.aiKeyRequired',
    'error.aiModelNotFound',
    'error.aiNotConfigured',
    'error.aiProposalAlreadyDecided',
    'error.aiProposalApprovalRequired',
    'error.aiProposalNotFound',
    'error.aiReasoningUnsupported',
    'error.alreadyAccepted',
    'error.apiTokenLimit',
    'error.apiTokenNotFound',
    'error.apiTokenScopeRequired',
    'error.boardNotFound',
    'error.cannotBlockSelf',
    'error.cannotHideUserReport',
    'error.commentNotFound',
    'error.confirmationRequired',
    'error.dayOrderInvalid',
    'error.deletedComment',
    'error.deletedPost',
    'error.forbidden',
    'error.idempotencyInProgress',
    'error.idempotencyKeyConflict',
    'error.idempotencyKeyRequired',
    'error.ifMatchRequired',
    'error.internal',
    'error.invalidApiToken',
    'error.invalidApiTokenExpiry',
    'error.invalidApiTokenLabel',
    'error.invalidApiTokenScopes',
    'error.invalidInput',
    'error.invalidJson',
    'error.invalidPagination',
    'error.itemNotFound',
    'error.kindNotFound',
    'error.kindNotInTrip',
    'error.notFound',
    'error.ownerAlreadyMember',
    'error.ownerCannotRemove',
    'error.ownerRoleImmutable',
    'error.parentCommentNotFound',
    'error.postNotFound',
    'error.profileNotFound',
    'error.rateLimited',
    'error.replacementKindRequired',
    'error.reportDuplicate',
    'error.reportNotFound',
    'error.requestTooLarge',
    'error.sameUsernameAsCurrent',
    'error.slugGenerateFailed',
    'error.slugTaken',
    'error.staleResource',
    'error.tripNotFound',
    'error.unauthorized',
    'error.uploadNotConfigured',
    'error.uploadNotFound',
    'error.usernameTaken',
    'error.withdrawnUser',
    'profile.toast.saved',
    'profile.toast.usernameChanged',
    'validation.attachmentUrlInvalid',
    'validation.bioTooLong',
    'validation.boardKeyPattern',
    'validation.boardKeyTooLong',
    'validation.boardRequired',
    'validation.bodyRequired',
    'validation.commentRequired',
    'validation.commentTooLong',
    'validation.emailInvalid',
    'validation.endDateBeforeStart',
    'validation.identifierRequired',
    'validation.kindsMax',
    'validation.kindsMin',
    'validation.memoTooLong',
    'validation.passwordConfirmRequired',
    'validation.passwordMismatch',
    'validation.passwordTooLong',
    'validation.passwordTooShort',
    'validation.privacyRequired',
    'validation.profileNameTooLong',
    'validation.profileNameTooShort',
    'validation.reportKindRequired',
    'validation.reportReasonRequired',
    'validation.reportTargetNotFound',
    'validation.richTextInvalid',
    'validation.scheduleKindDuplicate',
    'validation.scheduleKindKeyPattern',
    'validation.scheduleKindReference',
    'validation.termsRequired',
    'validation.titleRequired',
    'validation.titleTooLong',
    'validation.tripDestinationsMin',
    'validation.tripLengthPair',
    'validation.uploadContentMismatch',
    'validation.uploadEmpty',
    'validation.uploadTooLarge',
    'validation.uploadUnsupportedType',
    'validation.usernamePattern',
    'validation.usernameTooLong',
    'validation.usernameTooShort',
]

const readMessage = (messages: object, key: string) =>
    key.split('.').reduce<unknown>((value, name) => new Map<string, unknown>(Object.entries(value ?? {})).get(name), messages)

describe.each(CATALOGS)('%s 문구', (_locale, messages) => {
    test('코드가 던지는 문구 키가 모두 있다', () => {
        const keys = [...CODE_MESSAGE_KEYS, ...AUTH_ERROR_KEYS, ...Object.values(ERROR_MESSAGE)]
        expect(keys.filter((key) => typeof readMessage(messages, key) !== 'string')).toEqual([])
    })

    test('접두사마다 문구가 있다', () => {
        const isEmpty = (prefix: string) => Object.keys(readMessage(messages, prefix.slice(0, -1)) ?? {}).length === 0
        expect(MESSAGE_KEY_PREFIXES.filter(isEmpty)).toEqual([])
    })
})

describe('translateMessage', () => {
    test('문구 키는 번역하고 이미 문장인 값은 그대로 둔다', async () => {
        const t = await getTranslations()

        expect(translateMessage(t, 'error.tripNotFound')).toBe(ko.error.tripNotFound)
        expect(translateMessage(t, '서버가 보낸 문장')).toBe('서버가 보낸 문장')
    })

    test('맞는 문구가 없는 옛 접두사는 키로 보지 않는다', () => {
        expect(['trip.toast.saved', 'userState.toast.saved', 'toasts.saved'].filter(isMessageKey)).toEqual([])
    })
})

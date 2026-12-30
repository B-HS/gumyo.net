type GoogleLinkSentences = {
    cancelled: string
    expired: string
    refused: string
    notConfigured: string
    emailMismatch: string
    otherUser: string
    unverified: string
}

/** Gives every code with which the hub refuses to link a Google account its sentence. Codes that mean the same to the reader share one. */
export const createGoogleLinkMessages = ({
    cancelled,
    expired,
    refused,
    notConfigured,
    emailMismatch,
    otherUser,
    unverified,
}: GoogleLinkSentences) => ({
    'access_denied': cancelled,
    'state_mismatch': expired,
    'no_code': refused,
    'invalid_code': refused,
    'unable_to_get_user_info': refused,
    'PROVIDER_NOT_FOUND': notConfigured,
    'oauth_provider_not_found': notConfigured,
    "email_doesn't_match": emailMismatch,
    'account_already_linked_to_different_user': otherUser,
    'unable_to_link_account': unverified,
})

import { POINT_ACCEPTED, type PointReason } from '@shared/trip/constants/community'

export type PointLedgerEntry = {
    userId: string
    delta: number
    reason: PointReason
    refId: string
}

export type AcceptedCommentRef = {
    commentId: string
    authorId: string
}

/** Builds the ledger entry that takes back the points of an accepted comment, such as when that comment is deleted. */
export const buildRevocationLedger = ({ commentId, authorId }: AcceptedCommentRef): PointLedgerEntry[] => [
    { userId: authorId, delta: -POINT_ACCEPTED, reason: 'revoked', refId: commentId },
]

/**
 * Builds the ledger entries for accepting a comment. Changing the accepted comment first takes back the points of the previous one.
 * Accepting the same comment again adds nothing.
 */
export const buildAcceptanceLedger = ({
    previousAccepted,
    nextAccepted,
}: {
    previousAccepted: AcceptedCommentRef | null
    nextAccepted: AcceptedCommentRef
}): PointLedgerEntry[] => {
    if (previousAccepted?.commentId === nextAccepted.commentId) return []

    return [
        ...(previousAccepted === null ? [] : buildRevocationLedger(previousAccepted)),
        { userId: nextAccepted.authorId, delta: POINT_ACCEPTED, reason: 'accepted', refId: nextAccepted.commentId },
    ]
}

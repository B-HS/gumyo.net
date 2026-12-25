import type { z } from 'zod'
import type { MessageKey } from '@shared/trip/lib/message-key'

const getIssueKey = (issue: z.core.$ZodRawIssue): MessageKey => {
    if (issue.code === 'too_small') return issue.origin === 'string' && issue.minimum === 1 ? 'validation.required' : 'validation.tooSmall'
    if (issue.code === 'too_big') return 'validation.tooLarge'
    if (issue.code === 'invalid_value') return 'validation.invalidEnum'
    if (issue.code === 'invalid_format' && issue.format === 'uuid') return 'validation.invalidUuid'
    if (issue.code === 'invalid_format' && issue.format === 'url') return 'validation.invalidUrl'

    return 'validation.invalidType'
}

/**
 * Second argument of `zodResolver` that turns the English default messages of Zod into message keys. Messages written in the schema win.
 */
export const FORM_ISSUE_OPTIONS = { error: getIssueKey }

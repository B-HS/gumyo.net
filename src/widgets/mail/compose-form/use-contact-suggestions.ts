'use client'

import { useQuery } from '@tanstack/react-query'
import type { EmailAddress } from '@entities/mailbox/mailbox.schema'
import { mailboxSendersQueryOptions } from '@entities/mailbox/mailbox-message.query'

const NO_SUGGESTIONS: EmailAddress[] = []

export const useContactSuggestions = () => useQuery(mailboxSendersQueryOptions()).data ?? NO_SUGGESTIONS

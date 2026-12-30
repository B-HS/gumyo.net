import type { MailboxMessage } from '@entities/mailbox/mailbox.schema'

/** Name of the sender, or the address when there is no name. `undefined` when the mail names no sender. */
export const getSenderName = ({ fromAddress }: Pick<MailboxMessage, 'fromAddress'>) => fromAddress?.name || fromAddress?.address || undefined

import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'

/** Puts the accounts in the order of `accountIds`. An account that is not named goes to the end. */
export const sortMailboxAccounts = <Account extends Pick<MailboxAccount, 'id'>>(accounts: readonly Account[], accountIds: readonly number[]) => {
    const positions = new Map(accountIds.map((id, index) => [id, index]))
    const getPosition = ({ id }: Account) => positions.get(id) ?? accountIds.length
    return accounts.toSorted((first, second) => getPosition(first) - getPosition(second))
}

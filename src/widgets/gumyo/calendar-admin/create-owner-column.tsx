import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'

type OwnedRow = { userId: string; userEmail: string | null }

export const UNKNOWN_OWNER_TEXT = '알 수 없는 사용자'

/** Column of the owner. The hub has no email for a user who left, and that row says so. */
export const createOwnerColumn = <Row extends OwnedRow>(canOpenUsers: boolean): ResourceTableColumn<Row> => ({
    key: 'user',
    label: '사용자',
    render: ({ userId, userEmail }) =>
        userEmail === null ? (
            <span className='text-muted-foreground'>{UNKNOWN_OWNER_TEXT}</span>
        ) : (
            <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />
        ),
})

import type { RequestLog } from '@entities/gumyo/request-log/request-log.schema'
import { RequestStatus } from '@features/gumyo/request-table/request-status'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'

const CODE_CLASS_NAME = 'font-mono text-2xs'

/** Columns of the requests of one user. */
export const REQUEST_LOG_COLUMNS: readonly ResourceTableColumn<RequestLog>[] = [
    { key: 'createdAt', label: '시각', render: ({ createdAt }) => <Timestamp value={createdAt} /> },
    { key: 'method', label: '방법', className: CODE_CLASS_NAME, render: ({ method }) => method },
    {
        key: 'path',
        label: '주소',
        isPriority: true,
        render: ({ path }) => (
            <span title={path} className={`block max-w-48 truncate leading-normal md:max-w-96 ${CODE_CLASS_NAME}`}>
                {path}
            </span>
        ),
    },
    { key: 'statusCode', label: '응답 코드', isPriority: true, render: ({ statusCode }) => <RequestStatus statusCode={statusCode} /> },
    {
        key: 'durationMs',
        label: '걸린 시간',
        align: 'end',
        className: `${CODE_CLASS_NAME} tabular-nums`,
        render: ({ durationMs }) => (durationMs === null ? null : `${formatCount(durationMs)}ms`),
    },
    { key: 'errorCode', label: '오류 코드', className: CODE_CLASS_NAME, render: ({ errorCode }) => errorCode },
]

/** Columns of the requests of everybody. The user is left out for those who may not see users. */
export const createRequestLogColumns = (canOpenUsers: boolean): readonly ResourceTableColumn<RequestLog>[] =>
    canOpenUsers
        ? [
              ...REQUEST_LOG_COLUMNS,
              {
                  key: 'user',
                  label: '사용자',
                  render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers />,
              },
          ]
        : REQUEST_LOG_COLUMNS

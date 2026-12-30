'use client'

import type { FC } from 'react'
import type { RequestLog } from '@entities/gumyo/request-log/request-log.schema'
import { QuickView, type QuickViewProps } from '@features/gumyo/quick-view/quick-view'
import { RequestStatus } from '@features/gumyo/request-table/request-status'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'

type RequestLogQuickViewProps = Pick<QuickViewProps, 'isOpen' | 'onOpenChange'> & {
    request: RequestLog
    /** Whether the viewer has `user:get`. Without it nothing tells who sent the request. */
    canOpenUsers: boolean
}

const NONE_TEXT = '없음'

export const RequestLogQuickView: FC<RequestLogQuickViewProps> = ({ request, canOpenUsers, ...props }) => {
    const { method, path, statusCode, durationMs, errorCode, createdAt, userId, userEmail, ip, userAgent } = request
    const senderItems = canOpenUsers
        ? [
              {
                  id: 'user',
                  label: '사용자',
                  value:
                      userEmail === null ? (
                          NONE_TEXT
                      ) : (
                          <span className='inline-flex max-w-full'>
                              <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />
                          </span>
                      ),
              },
              { id: 'ip', label: 'IP', value: ip ?? NONE_TEXT, isMono: true },
              { id: 'user-agent', label: 'User-Agent', value: userAgent ?? NONE_TEXT, isMono: true },
          ]
        : []

    return (
        <QuickView
            {...props}
            title={`${method} ${path}`}
            description='요청 요약'
            items={[
                { id: 'path', label: '주소', value: path, isMono: true },
                { id: 'method', label: '방법', value: method, isMono: true },
                {
                    id: 'status',
                    label: '응답 코드',
                    value: (
                        <span className='inline-flex'>
                            <RequestStatus statusCode={statusCode} />
                        </span>
                    ),
                },
                { id: 'duration', label: '걸린 시간', value: durationMs === null ? NONE_TEXT : `${formatCount(durationMs)}ms`, isMono: true },
                { id: 'error-code', label: '오류 코드', value: errorCode ?? NONE_TEXT, isMono: true },
                { id: 'created', label: '시각', value: <Timestamp value={createdAt} /> },
                ...senderItems,
            ]}
        />
    )
}

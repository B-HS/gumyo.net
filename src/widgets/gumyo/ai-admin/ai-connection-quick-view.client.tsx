'use client'

import type { FC } from 'react'
import type { AiConnection } from '@entities/gumyo/ai-admin/ai-admin.schema'
import { AiConnectionStatusBadge } from '@features/gumyo/ai-connection/ai-connection-status-badge'
import { AI_PROVIDER_LABEL } from '@features/gumyo/ai-connection/ai-provider-label.constant'
import { QuickView, type QuickViewProps } from '@features/gumyo/quick-view/quick-view'
import { PlainText } from '@shared/ui/plain-text'
import { Timestamp } from '@shared/ui/timestamp'

type AiConnectionQuickViewProps = Pick<QuickViewProps, 'isOpen' | 'onOpenChange'> & { connection: AiConnection }

const AUTH_TYPE_LABEL = new Map([
    ['apikey', 'API 키'],
    ['oauth', 'OAuth'],
])

const renderTime = (value: string | null, emptyText: string) => (value ? <Timestamp value={value} /> : emptyText)

export const AiConnectionQuickView: FC<AiConnectionQuickViewProps> = ({ connection, ...props }) => (
    <QuickView
        {...props}
        title={connection.displayName}
        description='AI 연결 요약'
        items={[
            { id: 'user', label: '사용자', value: connection.userEmail },
            { id: 'provider', label: '제공자', value: AI_PROVIDER_LABEL[connection.provider] },
            { id: 'status', label: '상태', value: <AiConnectionStatusBadge status={connection.status} /> },
            ...(connection.statusDetail
                ? [{ id: 'status-detail', label: '상태 설명', value: <PlainText>{connection.statusDetail}</PlainText> }]
                : []),
            { id: 'auth-type', label: '인증 방식', value: AUTH_TYPE_LABEL.get(connection.authType) ?? connection.authType },
            { id: 'last-used', label: '마지막 사용', value: renderTime(connection.lastUsedAt, '사용 안 함') },
            { id: 'refreshed', label: '인증 갱신', value: renderTime(connection.lastRefreshedAt, '갱신 안 함') },
            { id: 'models-fetched', label: '모델 갱신', value: renderTime(connection.modelsFetchedAt, '갱신 안 함') },
            { id: 'created', label: '만든 날', value: <Timestamp value={connection.createdAt} /> },
        ]}
    />
)

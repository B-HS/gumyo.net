'use client'

import type { FC } from 'react'
import { CodeBlock } from '@sharpening/core/components/code-block'
import type { MetricsLog } from '@entities/gumyo/metrics-log/metrics-log.schema'
import { QuickView, type QuickViewProps } from '@features/gumyo/quick-view/quick-view'
import { formatJson } from '@shared/lib/format-json'
import { Timestamp } from '@shared/ui/timestamp'

type MetricsLogQuickViewProps = Pick<QuickViewProps, 'isOpen' | 'onOpenChange'> & { log: MetricsLog }

const NONE_TEXT = '없음'
const JSON_INDENT = 2

export const MetricsLogQuickView: FC<MetricsLogQuickViewProps> = ({ log, ...props }) => {
    const { deviceId, hostname, agentVersion, tokenAlias, receivedAt, payload } = log

    return (
        <QuickView
            {...props}
            title={hostname ?? deviceId}
            description='기기가 보낸 값'
            items={[
                { id: 'device', label: '기기 ID', value: deviceId, isMono: true },
                { id: 'agent', label: '수집기', value: agentVersion ?? NONE_TEXT, isMono: true },
                { id: 'token', label: '토큰', value: tokenAlias },
                { id: 'received', label: '받은 시각', value: <Timestamp value={receivedAt} /> },
            ]}>
            <div className='p-3.5'>
                <CodeBlock code={formatJson(payload, JSON_INDENT)} />
            </div>
        </QuickView>
    )
}

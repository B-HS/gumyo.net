import type { FC } from 'react'
import { Timestamp } from '@shared/ui/timestamp'

export type LogFeedEndMarkerProps = { oldestCreatedAt: string }

/** Date of the oldest log, drawn after one of the `LOG_END_LABEL` texts. */
export const LogFeedEndMarker: FC<LogFeedEndMarkerProps> = ({ oldestCreatedAt }) => (
    <>
        <span aria-hidden='true'>·</span>
        <Timestamp value={oldestCreatedAt} format='date' />
    </>
)

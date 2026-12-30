import type { FC } from 'react'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError, type LoadErrorProps } from '@shared/ui/load-error'

export type RecordPendingProps = Pick<LoadErrorProps, 'headingTag' | 'isRetrying'> & {
    error: unknown
    onRetry: () => unknown
    /** Title of the failure. */
    errorTitle?: string
    skeletonRowCount?: number
}

const DEFAULT_ROW_COUNT = 8

/** Stands in for a record that has not arrived: a skeleton while it loads, and the failure with a retry after that. */
export const RecordPending: FC<RecordPendingProps> = ({
    error,
    onRetry,
    errorTitle = LOAD_ERROR_LABELS.title,
    skeletonRowCount = DEFAULT_ROW_COUNT,
    ...errorProps
}) =>
    error ? (
        <LoadError {...LOAD_ERROR_LABELS} {...errorProps} title={errorTitle} variant='page' onRetry={() => void onRetry()} />
    ) : (
        <ListSkeleton label='불러오는 중' count={skeletonRowCount} />
    )

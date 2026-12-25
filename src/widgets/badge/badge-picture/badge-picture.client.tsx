'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { badgeImageOptions } from '@entities/badge/badge-image/badge-image.query'
import { getBadgeImagePath, type ImageFormat } from '@entities/badge/badge-image/badge-image-path'
import { describeImageError } from '@entities/badge/badge-image/describe-image-error'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { getBadgeLabel } from '@entities/badge/badge-set/get-badge-label'
import { BadgeImage } from '@features/badge/badge-image/badge-image'
import { useDebounce } from '@shared/hooks/use-debounce'

type BadgePictureProps = { badge: Badge; imageFormat: ImageFormat; variant: 'inline' | 'stage' }

const DISPLAY_SCALE = { inline: 0.5, stage: 1.2 } as const
const PATH_DELAY_MS = 300

export const BadgePicture: FC<BadgePictureProps> = ({ badge, imageFormat, variant }) => {
    const path = getBadgeImagePath(badge, imageFormat)
    const debouncedPath = useDebounce(path, PATH_DELAY_MS)
    const { data, error, refetch } = useQuery(badgeImageOptions(debouncedPath))
    const problem = error && describeImageError(error)

    return (
        <BadgeImage
            path={data?.path ?? null}
            label={getBadgeLabel(badge)}
            width={badge.width}
            height={badge.height}
            displayScale={DISPLAY_SCALE[variant]}
            variant={variant}
            isRefreshing={data !== undefined && data.path !== path}
            isComplete={data?.isComplete ?? true}
            problem={problem?.title ?? null}
            problemDescription={problem?.description}
            onRetry={() => refetch()}
        />
    )
}

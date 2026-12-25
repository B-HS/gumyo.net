import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { ICON_OPTIONS } from '@shared/badge/constants/icon-options'

const DEFAULT_LABEL = 'Badge'

export const getBadgeLabel = ({ text, icon, iconUrl }: Pick<Badge, 'text' | 'icon' | 'iconUrl'>) => {
    const iconLabel = iconUrl ? undefined : ICON_OPTIONS.find(({ value }) => value === icon)?.label

    return text.trim() || (iconLabel ?? DEFAULT_LABEL)
}

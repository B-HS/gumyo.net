import type { FC } from 'react'
import type { Record as ChartRecord } from '@entities/iidx-rank/checker/checker.dto'
import { LAMP_STATIC_BACKGROUNDS } from '@shared/iidx-rank/constants/dashboard'
import { ColorSwatch } from '@shared/ui/color-swatch'

export type LampSwatchProps = { lamp: ChartRecord['lamp']; className?: string }

export const LampSwatch: FC<LampSwatchProps> = ({ lamp, className }) => (
    <ColorSwatch className={className} style={{ background: LAMP_STATIC_BACKGROUNDS[lamp] }} />
)

import type { FC, PropsWithChildren } from 'react'
import { OG_THEME } from '@shared/lib/og/og-theme.constant'

export type OgFactProps = PropsWithChildren<{ label: string; width?: number; isFirst?: boolean; isSans?: boolean; valueFontSize?: number }>

export const OgFact: FC<OgFactProps> = ({
    label,
    children,
    width,
    isFirst = false,
    isSans = false,
    valueFontSize = OG_THEME.FACT_VALUE_FONT_SIZE,
}) => (
    <div
        style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: OG_THEME.FACT_GAP,
            ...(width === undefined ? { flexGrow: 1, flexShrink: 1, flexBasis: 0 } : { width, flexShrink: 0 }),
            minWidth: 0,
            paddingLeft: isFirst ? OG_THEME.INSET_X : OG_THEME.FACT_PADDING_X,
            paddingRight: OG_THEME.FACT_PADDING_X,
            backgroundColor: OG_THEME.COLOR.SURFACE,
        }}>
        <div
            style={{
                fontFamily: OG_THEME.FONT_FAMILY.MONO,
                fontSize: OG_THEME.FACT_LABEL_FONT_SIZE,
                letterSpacing: OG_THEME.EYEBROW_LETTER_SPACING,
                textTransform: 'uppercase',
                color: OG_THEME.COLOR.MUTED_FOREGROUND,
            }}>
            {label}
        </div>
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                height: OG_THEME.FACT_VALUE_HEIGHT,
                gap: OG_THEME.TAG_GAP,
                fontFamily: isSans ? OG_THEME.FONT_FAMILY.SANS : OG_THEME.FONT_FAMILY.MONO,
                fontSize: valueFontSize,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
            }}>
            {children}
        </div>
    </div>
)

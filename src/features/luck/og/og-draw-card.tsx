import type { FC } from 'react'
import { OG_THEME } from '@shared/lib/og/og-theme.constant'
import { formatDrawDate } from '@shared/luck/lib/format'

export type OgDrawCardProps = { episode: number; numbers: readonly number[]; bonusNumber: number; drawDate: string }

const DATE_BAND_HEIGHT = 80
const NUMBER_CELL_HEIGHT = 170
const NUMBER_FONT_SIZE = 72
const TITLE_FONT_SIZE = 104
const BONUS_LABEL_FONT_SIZE = 20
const BONUS_LABEL_BOTTOM = 14

const BAND_STYLE = {
    display: 'flex',
    alignItems: 'center',
    flexShrink: 0,
    paddingLeft: OG_THEME.INSET_X,
    paddingRight: OG_THEME.INSET_X,
    backgroundColor: OG_THEME.COLOR.BAND,
} as const

const NUMBER_CELL_STYLE = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
} as const

export const OgDrawCard: FC<OgDrawCardProps> = ({ episode, numbers, bonusNumber, drawDate }) => (
    <div
        style={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            height: '100%',
            gap: OG_THEME.LINE_WIDTH,
            backgroundColor: OG_THEME.COLOR.LINE,
            color: OG_THEME.COLOR.FOREGROUND,
            fontFamily: OG_THEME.FONT_FAMILY.SANS,
        }}>
        <div style={{ ...BAND_STYLE, height: OG_THEME.TOP_BAND_HEIGHT, gap: OG_THEME.SIGNAL_MARK_GAP, fontSize: OG_THEME.BRAND_FONT_SIZE }}>
            <div style={{ width: OG_THEME.SIGNAL_MARK_SIZE, height: OG_THEME.SIGNAL_MARK_SIZE, backgroundColor: OG_THEME.COLOR.SIGNAL }} />
            <div>로또 6/45</div>
        </div>
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                flexGrow: 1,
                paddingLeft: OG_THEME.INSET_X,
                paddingRight: OG_THEME.INSET_X,
                backgroundColor: OG_THEME.COLOR.SURFACE,
                fontSize: TITLE_FONT_SIZE,
                letterSpacing: `${OG_THEME.TITLE_LETTER_SPACING_EM}em`,
                whiteSpace: 'nowrap',
            }}>
            {`제 ${episode}회 추첨결과`}
        </div>
        <div
            style={{
                display: 'flex',
                flexShrink: 0,
                height: NUMBER_CELL_HEIGHT,
                gap: OG_THEME.LINE_WIDTH,
                fontFamily: OG_THEME.FONT_FAMILY.MONO,
                fontSize: NUMBER_FONT_SIZE,
            }}>
            {numbers.map((number) => (
                <div key={number} style={{ ...NUMBER_CELL_STYLE, backgroundColor: OG_THEME.COLOR.FOREGROUND, color: OG_THEME.COLOR.BAND }}>
                    {String(number)}
                </div>
            ))}
            <div style={{ ...NUMBER_CELL_STYLE, backgroundColor: OG_THEME.COLOR.SURFACE }}>
                <div>{String(bonusNumber)}</div>
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'center',
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: BONUS_LABEL_BOTTOM,
                        fontFamily: OG_THEME.FONT_FAMILY.SANS,
                        fontSize: BONUS_LABEL_FONT_SIZE,
                        color: OG_THEME.COLOR.MUTED_FOREGROUND,
                    }}>
                    보너스
                </div>
            </div>
        </div>
        <div style={{ ...BAND_STYLE, height: DATE_BAND_HEIGHT, fontSize: OG_THEME.FACT_VALUE_FONT_SIZE, color: OG_THEME.COLOR.MUTED_FOREGROUND }}>
            {`${formatDrawDate(drawDate)} 추첨`}
        </div>
    </div>
)

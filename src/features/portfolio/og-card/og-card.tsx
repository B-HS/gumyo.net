import type { FC } from 'react'
import { OWNER } from '@shared/constants/site'
import { OG_THEME } from '@shared/lib/og/og-theme.constant'

const { COLOR } = OG_THEME

export const OgCard: FC = () => (
    <div
        style={{
            background: COLOR.BAND,
            color: COLOR.MUTED_FOREGROUND,
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            justifyContent: 'space-between',
            padding: 80,
            width: '100%',
        }}>
        <div style={{ display: 'flex', fontSize: 28, letterSpacing: 10 }}>PORTFOLIO</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ color: COLOR.FOREGROUND, display: 'flex', fontSize: 128, letterSpacing: -2, lineHeight: 1 }}>{OWNER.name}</div>
            <div style={{ display: 'flex', fontSize: 36 }}>Frontend Engineer / AI Engineer</div>
        </div>
        <div style={{ display: 'flex', fontSize: 22, letterSpacing: 6 }}>FLUNTI · TOY PROJECTS · OSS</div>
    </div>
)

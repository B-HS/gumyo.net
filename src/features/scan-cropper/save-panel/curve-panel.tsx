'use client'

import { FieldDescription } from '@sharpening/core/components/field'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { formatSigned } from '@features/scan-cropper/save-panel/adjustment-controls'
import { CurveEditor } from '@features/scan-cropper/save-panel/curve-editor'
import {
    CURVE_CHANNELS,
    PARAMETRIC_KEYS,
    type CurveAdjustments,
    type CurveChannel,
    type CurveMode,
    type CurvePoints,
    type ParametricAdjustments,
} from '@shared/scan-cropper/lib/color-adjustments'
import { createParametricCurvePoints } from '@shared/scan-cropper/lib/tone-curve'
import { ColorSwatch } from '@shared/ui/color-swatch'
import { LabeledSlider } from '@shared/ui/labeled-slider'
import { SegmentedControl } from '@shared/ui/segmented-control'

export type CurvePanelProps = {
    curves: CurveAdjustments
    channel: CurveChannel
    mode: CurveMode
    parametric: ParametricAdjustments
    onChannelChange: (channel: CurveChannel) => void
    onModeChange: (mode: CurveMode) => void
    onChange: (channel: CurveChannel, points: CurvePoints) => void
    onParametricChange: (key: keyof ParametricAdjustments, value: number) => void
}

const COMPOSITE_COLOR = 'currentColor'
const CHANNEL_COLOR = {
    rgb: COMPOSITE_COLOR,
    red: '#d94848',
    green: '#3f9a5d',
    blue: '#4b74d0',
} as const satisfies Record<CurveChannel, string>
const CURVE_MODES = ['points', 'parametric'] as const satisfies readonly CurveMode[]
const PARAMETRIC_LIMIT = 100

const ignoreChange = () => {}

export const CurvePanel: FC<CurvePanelProps> = ({
    curves,
    channel,
    mode,
    parametric,
    onChannelChange,
    onModeChange,
    onChange,
    onParametricChange,
}) => {
    const t = useTranslations('adjust')

    const channelLabel = t(`curve.${channel}`)
    const parametricLabel = t('curve.parametric')

    return (
        <div className='flex min-w-0 flex-col gap-4'>
            <SegmentedControl
                isFullWidth
                aria-label={t('curve.mode')}
                options={CURVE_MODES.map((value) => ({ value, label: t(`curve.${value}`) }))}
                value={mode}
                onChange={onModeChange}
            />
            {mode === 'points' ? (
                <>
                    <SegmentedControl
                        columns={4}
                        aria-label={t('curve.channel')}
                        options={CURVE_CHANNELS.map((value) => ({
                            value,
                            label: (
                                <>
                                    <ColorSwatch size={8} style={{ backgroundColor: CHANNEL_COLOR[value] }} />
                                    <span className='truncate leading-normal'>{t(`curve.${value}`)}</span>
                                </>
                            ),
                        }))}
                        value={channel}
                        onChange={onChannelChange}
                    />
                    <CurveEditor
                        points={curves[channel]}
                        color={CHANNEL_COLOR[channel]}
                        label={`${channelLabel} ${t('curve.graph')}`}
                        getPointLabel={(index) => `${channelLabel} ${t('curve.point', { index: index + 1 })}`}
                        onChange={(points) => onChange(channel, points)}
                    />
                    <FieldDescription>{t('curve.hint')}</FieldDescription>
                </>
            ) : (
                <>
                    <CurveEditor
                        readOnly
                        points={createParametricCurvePoints(parametric)}
                        color={COMPOSITE_COLOR}
                        label={`${parametricLabel} ${t('curve.graph')}`}
                        getPointLabel={() => parametricLabel}
                        onChange={ignoreChange}
                    />
                    {PARAMETRIC_KEYS.map((key) => (
                        <LabeledSlider
                            isFocusShownOnlyByKeyboard
                            key={key}
                            label={t(`parametric.${key}`)}
                            value={parametric[key]}
                            display={formatSigned(parametric[key])}
                            min={-PARAMETRIC_LIMIT}
                            max={PARAMETRIC_LIMIT}
                            step={1}
                            hasRangeFill={false}
                            onChange={(value) => onParametricChange(key, value)}
                        />
                    ))}
                    <FieldDescription>{t('curve.parametricHint')}</FieldDescription>
                </>
            )}
        </div>
    )
}

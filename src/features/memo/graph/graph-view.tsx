'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { CHART_TONE_CLASS } from '@features/memo/chart/chart-tone.constant'
import { PlaneGraph } from '@features/memo/graph/plane-graph'
import { readGraph } from '@features/memo/graph/read-graph'
import { SurfaceGraph } from '@features/memo/graph/surface-graph'
import { LabeledSlider } from '@shared/ui/labeled-slider'

const SLIDER_REACH = 10
const SLIDER_STEP = 0.1

/** The graphs of the formulas in a code. The numbers in it can be moved to see what changes, and the code stays as it is. */
export const GraphView: FC<{ code: string }> = ({ code }) => {
    const [moved, setMoved] = useState<ReadonlyMap<string, number>>(new Map())

    const t = useTranslations('memo')
    const { curves, surfaces, constants, mistakes } = readGraph(code)
    const values = new Map(constants.map(({ name, value }) => [name, moved.get(name) ?? value]))

    return (
        <div data-slot='graph-view' className='flex flex-col'>
            {curves.length > 0 || surfaces.length === 0 ? <PlaneGraph curves={curves} constants={values} /> : null}
            {surfaces.map(({ id, text, expression }) => (
                <SurfaceGraph key={id} label={text} expression={expression} constants={values} />
            ))}
            {constants.length === 0 ? null : (
                <div className='flex flex-col gap-3 border-t border-border p-3 print:hidden'>
                    {constants.map(({ name, value }) => {
                        const reach = Math.max(SLIDER_REACH, Math.abs(value) * 2)
                        return (
                            <LabeledSlider
                                key={name}
                                label={name}
                                min={-reach}
                                max={reach}
                                step={SLIDER_STEP}
                                value={values.get(name) ?? value}
                                display={String(Number((values.get(name) ?? value).toPrecision(6)))}
                                onChange={(next) => setMoved(new Map([...moved, [name, next]]))}
                            />
                        )
                    })}
                </div>
            )}
            {curves.length > 1 ? (
                <ul className='flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-3 py-1.5'>
                    {curves.map(({ id, text }, index) => (
                        <li key={id} className='flex items-center gap-1.5 font-mono text-2xs leading-4'>
                            <span aria-hidden='true' className={cn('h-0.5 w-3 bg-current', CHART_TONE_CLASS[index % CHART_TONE_CLASS.length])} />
                            {text}
                        </li>
                    ))}
                </ul>
            ) : null}
            {mistakes.length === 0 ? null : (
                <p role='alert' className='border-t border-border px-3 py-1.5 text-2xs leading-4 wrap-anywhere text-muted-foreground'>
                    {t('graph.mistake', { formula: mistakes.join(', ') })}
                </p>
            )}
        </div>
    )
}

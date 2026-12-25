'use client'

import { ChevronDown, RotateCcw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@sharpening/core/components/collapsible'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
import type { ColorMixerRange, CurveChannel, SelectiveRange } from '@shared/scan-cropper/lib/color-adjustments'
import { BarStrip } from '@shared/ui/bar-strip'
import { ADJUSTMENT_TABS, type AdjustmentTab } from '@features/scan-cropper/save-panel/adjustment-controls'
import { AdjustmentFields } from '@features/scan-cropper/save-panel/adjustment-fields'
import { CurvePanel } from '@features/scan-cropper/save-panel/curve-panel'
import { MixerPanel } from '@features/scan-cropper/save-panel/mixer-panel'
import { OutputFields } from '@features/scan-cropper/save-panel/output-fields'
import { SelectivePanel } from '@features/scan-cropper/save-panel/selective-panel'
import { isControlTab, type SaveSettingsState } from '@features/scan-cropper/save-panel/use-save-settings'

type AdvancedSettingsProps = { state: SaveSettingsState; maxWidth: number | null }

export const AdvancedSettings: FC<AdvancedSettingsProps> = ({ state, maxWidth }) => {
    const [curveChannel, setCurveChannel] = useState<CurveChannel>('rgb')
    const [mixerRange, setMixerRange] = useState<ColorMixerRange>('red')
    const [selectiveRange, setSelectiveRange] = useState<SelectiveRange>('reds')
    const t = useTranslations()

    const { settings, fileName, defaultFileName, activeTab, changedTabs, setActiveTab, updateOutput, updatePipeline, resetTab, resetAll } = state
    const { adjustments, curves, curveMode, parametric, mixer, selective, selectiveMode } = settings.pipeline
    const hasChanges = changedTabs.length > 0
    const changedDot = <span aria-hidden='true' data-slot='changed-dot' className='size-1.5 shrink-0 bg-signal' />

    const handleTabChange = (value: string) => {
        const nextTab = ADJUSTMENT_TABS.find((tab) => tab.value === value)
        if (nextTab) setActiveTab(nextTab.value)
    }

    const renderFields = (tab: AdjustmentTab) => {
        if (isControlTab(tab)) {
            return (
                <AdjustmentFields
                    tab={tab}
                    adjustments={adjustments}
                    onChange={(key, value) => updatePipeline((pipeline) => ({ adjustments: { ...pipeline.adjustments, [key]: value } }))}
                />
            )
        }

        if (tab === 'curve') {
            return (
                <CurvePanel
                    curves={curves}
                    channel={curveChannel}
                    mode={curveMode}
                    parametric={parametric}
                    onChannelChange={setCurveChannel}
                    onModeChange={(mode) => updatePipeline(() => ({ curveMode: mode }))}
                    onChange={(channel, points) => updatePipeline((pipeline) => ({ curves: { ...pipeline.curves, [channel]: points } }))}
                    onParametricChange={(key, value) => updatePipeline((pipeline) => ({ parametric: { ...pipeline.parametric, [key]: value } }))}
                />
            )
        }

        if (tab === 'mixer') {
            return (
                <MixerPanel
                    mixer={mixer}
                    range={mixerRange}
                    onRangeChange={setMixerRange}
                    onChange={(range, key, value) =>
                        updatePipeline((pipeline) => ({ mixer: { ...pipeline.mixer, [range]: { ...pipeline.mixer[range], [key]: value } } }))
                    }
                />
            )
        }

        if (tab === 'selective') {
            return (
                <SelectivePanel
                    selective={selective}
                    range={selectiveRange}
                    mode={selectiveMode}
                    onRangeChange={setSelectiveRange}
                    onModeChange={(mode) => updatePipeline(() => ({ selectiveMode: mode }))}
                    onChange={(range, key, value) =>
                        updatePipeline((pipeline) => ({
                            selective: { ...pipeline.selective, [range]: { ...pipeline.selective[range], [key]: value } },
                        }))
                    }
                />
            )
        }

        return (
            <OutputFields
                settings={{ ...settings.output, fileName }}
                onChange={updateOutput}
                maxWidth={maxWidth}
                defaultFileName={defaultFileName}
                format={settings.format}
            />
        )
    }

    return (
        <Collapsible>
            <CollapsibleTrigger className='flex h-9 w-full items-center gap-1.5 border-b border-border px-3.5 text-xs font-semibold transition-colors hover:bg-muted/60 focus-visible:-outline-offset-1'>
                {t('save.advanced')}
                {hasChanges ? changedDot : null}
                <ChevronDown aria-hidden='true' className='ms-auto size-3.5 text-muted-foreground' />
            </CollapsibleTrigger>
            <CollapsibleContent>
                <Tabs value={activeTab} onValueChange={handleTabChange}>
                    <TabsList asChild aria-label={t('save.adjustments')}>
                        <BarStrip>
                            {ADJUSTMENT_TABS.map(({ value, labelKey }) => (
                                <TabsTrigger key={value} value={value} className='last:border-e-0'>
                                    {t(labelKey)}
                                    {changedTabs.includes(value) ? changedDot : null}
                                </TabsTrigger>
                            ))}
                        </BarStrip>
                    </TabsList>
                    {ADJUSTMENT_TABS.map(({ value, labelKey }) => (
                        <TabsContent key={value} value={value} className='flex flex-col gap-4 p-3.5'>
                            <div className='flex h-6 items-center justify-between'>
                                <h4 className='text-2xs font-medium text-muted-foreground'>{t(labelKey)}</h4>
                                <Button variant='ghost' size='xs' disabled={!changedTabs.includes(value)} onClick={() => resetTab(value)}>
                                    <RotateCcw aria-hidden='true' />
                                    {t('save.resetTab')}
                                </Button>
                            </div>
                            {renderFields(value)}
                        </TabsContent>
                    ))}
                </Tabs>
                <div className='border-t border-border p-3'>
                    <Button variant='ghost' size='sm' disabled={!hasChanges} onClick={resetAll}>
                        <RotateCcw aria-hidden='true' />
                        {t('save.resetAll')}
                    </Button>
                </div>
            </CollapsibleContent>
        </Collapsible>
    )
}

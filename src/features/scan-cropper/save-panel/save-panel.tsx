'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Marker } from '@sharpening/core/components/marker'
import { getRotatedSize } from '@shared/scan-cropper/lib/export-image'
import type { ScanResult } from '@shared/scan-cropper/lib/image.type'
import { PageBar } from '@shared/ui/page-bar'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SectionBar } from '@shared/ui/section-bar'
import { PixelSizeText } from '@features/scan-cropper/pixel-size-text/pixel-size-text'
import { AdvancedSettings } from '@features/scan-cropper/save-panel/advanced-settings'
import { ResultPreview } from '@features/scan-cropper/save-panel/result-preview'
import { SaveActions } from '@features/scan-cropper/save-panel/save-actions'
import { SaveOptions } from '@features/scan-cropper/save-panel/save-options'
import { useExportImage } from '@features/scan-cropper/save-panel/use-export-image'
import { getOutputSize, useSaveSettings } from '@features/scan-cropper/save-panel/use-save-settings'

export type SavePanelProps = {
    result: ScanResult | null
    sourceFileName: string
    isScanning: boolean
    isPhotoLoading: boolean
    isStale: boolean
    onScan: () => void
}

export const SavePanel: FC<SavePanelProps> = ({ result, sourceFileName, isScanning, isPhotoLoading, isStale, onScan }) => {
    const t = useTranslations()
    const state = useSaveSettings(sourceFileName)
    const { settings, exportFileName, setResolution, updateSettings } = state
    const { previewRef, blob, isExporting, hasError } = useExportImage(result, settings)
    const outputSize = result ? getOutputSize(result.image, settings) : null
    const maxWidth = result ? getRotatedSize(result.image.width, result.image.height, settings.output.rotation).width : null

    return (
        <aside className='flex min-h-0 min-w-0 flex-col bg-card lg:sticky lg:top-header lg:max-h-[calc(100dvh-var(--sp-dim-header-height))]'>
            <ScrollFrame className='flex-1' viewportClassName='max-lg:overflow-visible' contentClassName='flex flex-col *:shrink-0'>
                <PageBar
                    title={t('result.title')}
                    titleTag='h2'
                    end={
                        result ? (
                            <Marker
                                tone={isStale ? 'signal' : 'neutral'}
                                label={t(isStale ? 'result.changed' : 'result.latest')}
                                className={isStale ? 'px-3.5 text-signal' : 'px-3.5 text-muted-foreground'}
                            />
                        ) : null
                    }
                />
                <ResultPreview
                    result={result}
                    outputSize={outputSize}
                    previewRef={previewRef}
                    isScanning={isScanning}
                    isPhotoLoading={isPhotoLoading}
                    isStale={isStale}
                    onScan={onScan}
                />
                <SectionBar
                    title={t('save.heading')}
                    headingTag='h3'
                    meta={
                        outputSize ? (
                            <span className='shrink-0 text-2xs text-muted-foreground'>
                                {t.rich('save.outputSize', { ...outputSize, n: (size) => <PixelSizeText>{size}</PixelSizeText> })}
                            </span>
                        ) : null
                    }
                />
                <SaveOptions settings={settings} isDisabled={result === null} onResolutionChange={setResolution} onChange={updateSettings} />
                <SaveActions
                    blob={blob}
                    format={settings.format}
                    fileName={exportFileName}
                    isExporting={isExporting}
                    isBlocked={isScanning || isPhotoLoading}
                    hasError={hasError}
                />
                <AdvancedSettings state={state} maxWidth={maxWidth} />
            </ScrollFrame>
        </aside>
    )
}

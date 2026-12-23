'use client'

import { useEffect, useRef, useState, type ChangeEvent, type FC } from 'react'
import { ChevronDown, Download, FlipHorizontal2, FlipVertical2, Loader2, RotateCcw, ScanLine, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { EXPORT_FORMAT_OPTIONS, type ExportFormat, type ScanMode } from '@shared/constants/scanner'
import { SCAN_MODE_KEY } from '@shared/i18n/scan-mode-keys'
import { useI18n } from '@shared/i18n/use-i18n'
import { drawTransformedImage, fitToWidth, getPreviewSize, getRotatedSize, type ExportRotation, type ImageSize } from '@shared/lib/export-image'
import { formatFileSize } from '@shared/lib/file-size'
import {
    applyColorAdjustments,
    DEFAULT_COLOR_ADJUSTMENTS,
    DEFAULT_COLOR_MIXER_ADJUSTMENTS,
    DEFAULT_CURVE_ADJUSTMENTS,
    DEFAULT_PARAMETRIC_ADJUSTMENTS,
    DEFAULT_SELECTIVE_ADJUSTMENTS,
    isDefaultColorMixer,
    isDefaultCurveAdjustments,
    isDefaultParametricAdjustments,
    isDefaultPipeline,
    isDefaultSelectiveColor,
    type ColorAdjustments,
    type ColorMixerAdjustments,
    type ColorMixerRange,
    type ColorMixerValue,
    type ColorPipeline,
    type CurveAdjustments,
    type CurveChannel,
    type CurveMode,
    type CurvePoints,
    type ParametricAdjustments,
    type SelectiveAdjustments,
    type SelectiveMode,
    type SelectiveRange,
    type SelectiveValue,
} from '@shared/lib/color-adjustments'
import { buildDefaultExportBase, buildExportFileName, canvasToBlob, downloadBlob, imageToCanvas } from '@shared/lib/image'
import { clamp } from '@shared/lib/math'
import { shareImage } from '@shared/lib/share-image'
import { useShareCapability } from '@shared/lib/use-share-capability'
import { cn } from '@shared/lib/utils'
import type { RgbaImage } from '@shared/types/image'
import { Button } from '@shared/ui/button'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { AdjustmentSlider } from '@features/save-panel/adjustment-slider'
import {
    ADJUSTMENT_CONTROLS,
    ADJUSTMENT_TABS,
    formatAdjustmentValue,
    type AdjustmentControlTab,
    type AdjustmentTab,
} from '@features/save-panel/adjustment-controls'
import { CurvePanel } from '@features/save-panel/curve-panel'
import { MixerPanel } from '@features/save-panel/mixer-panel'
import { SelectivePanel } from '@features/save-panel/selective-panel'

type SavePanelProps = {
    result: RgbaImage | null
    resultVersion: number
    mode: ScanMode
    sourceFileName: string | null
    isProcessing: boolean
    isSourceLoading: boolean
    isStale: boolean
    onScan: () => void
}

type ExportState = {
    key: string
    blob: Blob | null
    bytes: number | null
    error: boolean
}

const RESOLUTION_OPTIONS = [
    { value: 'original', labelKey: 'resolution.original' },
    { value: '75', labelKey: 'resolution.75' },
    { value: '50', labelKey: 'resolution.50' },
    { value: '25', labelKey: 'resolution.25' },
] as const

type ResolutionPreset = (typeof RESOLUTION_OPTIONS)[number]['value']

const RESOLUTION_SCALES: Record<ResolutionPreset, number> = {
    original: 1,
    '75': 0.75,
    '50': 0.5,
    '25': 0.25,
}

const ROTATIONS: ExportRotation[] = [0, 90, 180, 270]
const DEFAULT_QUALITY = 0.92
const QUALITY_MIN = 40
const QUALITY_MAX = 100
const EXPORT_DEBOUNCE_MS = 160
const PREVIEW_MAX_EDGE = 900
const MIN_EXPORT_WIDTH = 64

const CONTROL_TABS = ['light', 'color', 'detail', 'effects'] as const

const isControlTab = (tab: AdjustmentTab): tab is AdjustmentControlTab => CONTROL_TABS.some((value) => value === tab)

const getOutputSize = (rotatedSize: ImageSize, preset: ResolutionPreset, rawCustomWidth: string): ImageSize => {
    const parsedWidth = Number(rawCustomWidth)
    const customWidth = rawCustomWidth.trim() !== '' && Number.isFinite(parsedWidth) && parsedWidth > 0 ? parsedWidth : null
    const targetWidth = customWidth ?? rotatedSize.width * RESOLUTION_SCALES[preset]
    const minimumWidth = Math.min(MIN_EXPORT_WIDTH, rotatedSize.width)

    return fitToWidth(rotatedSize, clamp(Math.round(targetWidth), minimumWidth, rotatedSize.width))
}

export const SavePanel: FC<SavePanelProps> = ({ result, resultVersion, mode, sourceFileName, isProcessing, isSourceLoading, isStale, onScan }) => {
    const { locale, t } = useI18n()
    const previewRef = useRef<HTMLCanvasElement>(null)
    const [format, setFormat] = useState<ExportFormat>('png')
    const [quality, setQuality] = useState(DEFAULT_QUALITY)
    const [resolution, setResolution] = useState<ResolutionPreset>('original')
    const [rotation, setRotation] = useState<ExportRotation>(0)
    const [flipX, setFlipX] = useState(false)
    const [flipY, setFlipY] = useState(false)
    const [customWidth, setCustomWidth] = useState('')
    const [fileNameState, setFileNameState] = useState({ source: sourceFileName, value: '' })
    const [exportState, setExportState] = useState<ExportState | null>(null)
    const [adjustments, setAdjustments] = useState<ColorAdjustments>(DEFAULT_COLOR_ADJUSTMENTS)
    const [curves, setCurves] = useState<CurveAdjustments>(DEFAULT_CURVE_ADJUSTMENTS)
    const [curveMode, setCurveMode] = useState<CurveMode>('points')
    const [parametric, setParametric] = useState<ParametricAdjustments>(DEFAULT_PARAMETRIC_ADJUSTMENTS)
    const [mixer, setMixer] = useState<ColorMixerAdjustments>(DEFAULT_COLOR_MIXER_ADJUSTMENTS)
    const [selective, setSelective] = useState<SelectiveAdjustments>(DEFAULT_SELECTIVE_ADJUSTMENTS)
    const [selectiveMode, setSelectiveMode] = useState<SelectiveMode>('relative')
    const [activeAdjustmentTab, setActiveAdjustmentTab] = useState<AdjustmentTab>('light')
    const [activeCurveChannel, setActiveCurveChannel] = useState<CurveChannel>('rgb')
    const [activeMixerRange, setActiveMixerRange] = useState<ColorMixerRange>('red')
    const [activeSelectiveRange, setActiveSelectiveRange] = useState<SelectiveRange>('reds')
    const shareCapability = useShareCapability()

    const fileName = fileNameState.source === sourceFileName ? fileNameState.value : ''
    const pipeline: ColorPipeline = { adjustments, curves, curveMode, parametric, mixer, selective, selectiveMode }
    const exportKey = result
        ? `${resultVersion}|${format}|${quality}|${resolution}|${rotation}|${flipX}|${flipY}|${customWidth}|${JSON.stringify(pipeline)}`
        : null
    const isCurrentExport = exportKey !== null && exportState?.key === exportKey
    const exportBlob = isCurrentExport ? (exportState?.blob ?? null) : null
    const estimatedBytes = isCurrentExport ? (exportState?.bytes ?? null) : null
    const hasExportError = isCurrentExport && exportState?.error === true
    const isExporting = exportKey !== null && !isCurrentExport
    const defaultBase = sourceFileName ? buildDefaultExportBase(sourceFileName) : 'scan'
    const effectiveBase = fileName.trim() || defaultBase
    const rotatedSize = result ? getRotatedSize(result.width, result.height, rotation) : null
    const outputSize = rotatedSize ? getOutputSize(rotatedSize, resolution, customWidth) : null
    const resolutionOptions = RESOLUTION_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))
    const qualityPercent = Math.round(quality * 100)
    const formatLabel = format === 'png' ? 'PNG' : 'JPG'
    const hasCurveAdjustments = curveMode === 'points' ? !isDefaultCurveAdjustments(curves) : !isDefaultParametricAdjustments(parametric)
    const hasMixerAdjustments = !isDefaultColorMixer(mixer)
    const hasSelectiveAdjustments = !isDefaultSelectiveColor(selective)
    const hasAdjustments = !isDefaultPipeline(pipeline)
    const hasOutput = rotation !== 0 || flipX || flipY || customWidth.trim() !== '' || fileName.trim() !== ''
    const hasAdvanced = hasAdjustments || hasOutput
    const activeAdjustmentTabInfo = ADJUSTMENT_TABS.find((tab) => tab.value === activeAdjustmentTab) ?? ADJUSTMENT_TABS[0]
    const hasActiveTabAdjustments = (() => {
        if (activeAdjustmentTab === 'output') {
            return hasOutput
        }

        if (activeAdjustmentTab === 'curve') {
            return hasCurveAdjustments
        }

        if (activeAdjustmentTab === 'mixer') {
            return hasMixerAdjustments
        }

        if (activeAdjustmentTab === 'selective') {
            return hasSelectiveAdjustments
        }

        return ADJUSTMENT_CONTROLS[activeAdjustmentTab].some((control) => adjustments[control.key] !== DEFAULT_COLOR_ADJUSTMENTS[control.key])
    })()
    const isDownloadDisabled = !exportBlob || isExporting || isProcessing || isSourceLoading
    const isShareAvailable = shareCapability.supported
    const isMobileShare = isShareAvailable && shareCapability.mobile
    const estimatedLabel = isExporting ? t('save.calculating') : estimatedBytes === null ? '—' : formatFileSize(estimatedBytes, locale)

    const handleResolutionChange = (next: ResolutionPreset) => {
        setResolution(next)
        setCustomWidth('')
    }

    const handleCustomWidthChange = (event: ChangeEvent<HTMLInputElement>) => {
        setCustomWidth(event.target.value)
    }

    const handleFileNameChange = (event: ChangeEvent<HTMLInputElement>) => {
        setFileNameState({ source: sourceFileName, value: event.target.value })
    }

    const handleResetOutput = () => {
        setRotation(0)
        setFlipX(false)
        setFlipY(false)
        setCustomWidth('')
        setFileNameState({ source: sourceFileName, value: '' })
    }

    const handleResetAll = () => {
        setAdjustments(DEFAULT_COLOR_ADJUSTMENTS)
        setCurves(DEFAULT_CURVE_ADJUSTMENTS)
        setParametric(DEFAULT_PARAMETRIC_ADJUSTMENTS)
        setMixer(DEFAULT_COLOR_MIXER_ADJUSTMENTS)
        setSelective(DEFAULT_SELECTIVE_ADJUSTMENTS)
        handleResetOutput()
    }

    const handleResetTab = () => {
        if (activeAdjustmentTab === 'output') {
            handleResetOutput()
            return
        }

        if (activeAdjustmentTab === 'curve') {
            setCurves(DEFAULT_CURVE_ADJUSTMENTS)
            setParametric(DEFAULT_PARAMETRIC_ADJUSTMENTS)
            return
        }

        if (activeAdjustmentTab === 'mixer') {
            setMixer(DEFAULT_COLOR_MIXER_ADJUSTMENTS)
            return
        }

        if (activeAdjustmentTab === 'selective') {
            setSelective(DEFAULT_SELECTIVE_ADJUSTMENTS)
            return
        }

        setAdjustments((previous) => {
            const next = { ...previous }

            for (const control of ADJUSTMENT_CONTROLS[activeAdjustmentTab]) {
                next[control.key] = DEFAULT_COLOR_ADJUSTMENTS[control.key]
            }

            return next
        })
    }

    const handleAdjustmentChange = (key: keyof ColorAdjustments, value: number) => {
        setAdjustments((previous) => ({ ...previous, [key]: value }))
    }

    const handleCurveChange = (channel: CurveChannel, points: CurvePoints) => {
        setCurves((previous) => ({ ...previous, [channel]: points }))
    }

    const handleMixerChange = (range: ColorMixerRange, key: keyof ColorMixerValue, value: number) => {
        setMixer((previous) => ({ ...previous, [range]: { ...previous[range], [key]: value } }))
    }

    const handleParametricChange = (key: keyof ParametricAdjustments, value: number) => {
        setParametric((previous) => ({ ...previous, [key]: value }))
    }

    const handleSelectiveChange = (range: SelectiveRange, key: keyof SelectiveValue, value: number) => {
        setSelective((previous) => ({ ...previous, [range]: { ...previous[range], [key]: value } }))
    }

    const handleDownload = () => {
        if (!exportBlob || isDownloadDisabled) {
            return
        }

        const outputFileName = buildExportFileName(effectiveBase, format)
        downloadBlob(exportBlob, outputFileName)
        toast.success(t('toast.saved'), { description: outputFileName })
    }

    const handleShare = async () => {
        if (!exportBlob || isDownloadDisabled) {
            return
        }

        const outputFileName = buildExportFileName(effectiveBase, format)

        try {
            await shareImage(exportBlob, outputFileName, format, t('save.shareTitle'))
        } catch (error) {
            if (error instanceof Error && error.name === 'AbortError') {
                return
            }

            toast.error(t('errors.shareFailed'))
        }
    }

    useEffect(() => {
        if (!result || !exportKey) {
            return
        }

        let cancelled = false

        const timer = window.setTimeout(async () => {
            try {
                const colorPipeline: ColorPipeline = { adjustments, curves, curveMode, parametric, mixer, selective, selectiveMode }
                const rotated = getRotatedSize(result.width, result.height, rotation)
                const output = getOutputSize(rotated, resolution, customWidth)
                const source = imageToCanvas(result)
                const previewCanvas = previewRef.current

                if (previewCanvas) {
                    const preview = getPreviewSize(output, PREVIEW_MAX_EDGE)
                    previewCanvas.width = preview.width
                    previewCanvas.height = preview.height
                    const previewContext = previewCanvas.getContext('2d')

                    if (previewContext) {
                        drawTransformedImage(
                            previewContext,
                            source,
                            result.width,
                            result.height,
                            { rotation, flipX, flipY },
                            preview.width,
                            preview.height,
                        )
                        applyColorAdjustments(previewContext, preview.width, preview.height, colorPipeline)
                    }
                }

                const exportCanvas = document.createElement('canvas')
                exportCanvas.width = output.width
                exportCanvas.height = output.height
                const exportContext = exportCanvas.getContext('2d')

                if (!exportContext) {
                    throw new Error('canvas-context-failed')
                }

                drawTransformedImage(exportContext, source, result.width, result.height, { rotation, flipX, flipY }, output.width, output.height)
                applyColorAdjustments(exportContext, output.width, output.height, colorPipeline)
                const blob = await canvasToBlob(exportCanvas, format, quality)

                if (cancelled) {
                    return
                }

                setExportState({ key: exportKey, blob, bytes: blob.size, error: false })
            } catch {
                if (cancelled) {
                    return
                }

                setExportState({ key: exportKey, blob: null, bytes: null, error: true })
            }
        }, EXPORT_DEBOUNCE_MS)

        return () => {
            cancelled = true
            window.clearTimeout(timer)
        }
    }, [
        adjustments,
        curveMode,
        curves,
        customWidth,
        exportKey,
        flipX,
        flipY,
        format,
        mixer,
        parametric,
        quality,
        resolution,
        result,
        rotation,
        selective,
        selectiveMode,
    ])

    return (
        <aside className='flex min-h-0 flex-col bg-background lg:sticky lg:top-12 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto'>
            <div className='flex items-center justify-between gap-2 border-b border-border px-3 py-2 lg:h-11 lg:py-0'>
                <h2 className='text-[10px] font-medium tracking-[0.16em] uppercase'>{t('result.title')}</h2>
                {result &&
                    (isStale ? (
                        <span className='inline-flex items-center gap-1.5 text-[9px] tracking-[0.1em] text-scan uppercase'>
                            <span className='size-1.5 bg-scan' />
                            {t('result.changed')}
                        </span>
                    ) : (
                        <span className='inline-flex items-center gap-1.5 text-[9px] tracking-[0.1em] text-muted-foreground uppercase'>
                            <span className='size-1.5 bg-foreground' />
                            {t('result.latest')}
                        </span>
                    ))}
            </div>

            <div className='border-b border-border p-3'>
                <div className='relative flex min-h-[220px] items-center justify-center border border-border bg-muted/20 p-2'>
                    {result && (
                        <canvas
                            ref={previewRef}
                            role='img'
                            aria-label={t('result.previewAria')}
                            className='max-h-[300px] w-auto max-w-full border border-border bg-white'
                        />
                    )}
                    {!result && !isProcessing && (
                        <div className='absolute inset-0 flex flex-col items-center justify-center p-4 text-center'>
                            <ScanLine className='size-5 text-muted-foreground' />
                            <p className='mt-3 text-[11px] font-medium'>{t('result.emptyTitle')}</p>
                            <p className='mt-1 max-w-[24ch] text-[10px] leading-4 text-muted-foreground'>{t('result.emptyBody')}</p>
                            <Button variant='outline' size='sm' className='mt-3' onClick={onScan} disabled={isProcessing || isSourceLoading}>
                                {t('result.scanCta')}
                            </Button>
                        </div>
                    )}
                    {isProcessing && (
                        <div className='absolute inset-0 z-10 flex items-center justify-center bg-background/80'>
                            <span role='status' className='flex items-center gap-1.5 text-[10px] font-medium tracking-[0.12em] uppercase'>
                                <Loader2 className='size-3.5 animate-spin text-scan' />
                                {t('result.scanning')}
                            </span>
                        </div>
                    )}
                </div>

                {result && (
                    <div className='mt-2 flex items-center justify-between gap-2 text-[9px] tracking-[0.1em] text-muted-foreground uppercase'>
                        <span>{t('save.previewNote')}</span>
                        {outputSize && (
                            <span className='font-mono'>{t('save.outputSize', { width: outputSize.width, height: outputSize.height })}</span>
                        )}
                    </div>
                )}

                {result && (
                    <div className='mt-2 flex items-center justify-between gap-2 border-t border-border pt-2 text-[10px] text-muted-foreground'>
                        <span>{t('result.meta', { mode: t(SCAN_MODE_KEY[mode]), width: result.width, height: result.height })}</span>
                        <span>{t('result.processed')}</span>
                    </div>
                )}

                {result && isStale && <p className='mt-2 text-[10px] leading-4 text-scan'>{t('save.staleNote')}</p>}
            </div>

            <div className='p-3'>
                <div className='flex items-baseline justify-between gap-2'>
                    <h3 className='text-[10px] font-medium tracking-[0.16em] uppercase'>{t('save.heading')}</h3>
                    {outputSize && (
                        <span className='font-mono text-[9px] text-muted-foreground'>
                            {t('save.outputSize', { width: outputSize.width, height: outputSize.height })}
                        </span>
                    )}
                </div>

                <div className='mt-3 space-y-3'>
                    <div>
                        <div className='mb-1 flex items-center justify-between'>
                            <span className='text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>{t('save.resolution')}</span>
                            {customWidth.trim() !== '' && (
                                <span className='text-[9px] tracking-[0.08em] text-scan uppercase'>{t('save.customWidth')}</span>
                            )}
                        </div>
                        <SegmentedControl
                            options={resolutionOptions}
                            value={resolution}
                            onChange={handleResolutionChange}
                            ariaLabel={t('save.resolution')}
                            disabled={!result}
                        />
                    </div>

                    <div className={cn('grid gap-2', format === 'jpeg' ? 'grid-cols-2' : 'grid-cols-1')}>
                        <div>
                            <span className='mb-1 block text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>
                                {t('save.format')}
                            </span>
                            <SegmentedControl
                                options={EXPORT_FORMAT_OPTIONS}
                                value={format}
                                onChange={setFormat}
                                ariaLabel={t('save.format')}
                                disabled={!result}
                            />
                        </div>
                        {format === 'jpeg' && (
                            <div>
                                <div className='mb-1 flex items-center justify-between'>
                                    <span className='text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>
                                        {t('save.quality')}
                                    </span>
                                    <span className='font-mono text-[9px] text-muted-foreground'>{qualityPercent}%</span>
                                </div>
                                <input
                                    type='range'
                                    min={QUALITY_MIN}
                                    max={QUALITY_MAX}
                                    step={1}
                                    value={qualityPercent}
                                    onChange={(event) => setQuality(Number(event.target.value) / 100)}
                                    disabled={!result}
                                    aria-label={t('save.quality')}
                                    className='range-edge w-full'
                                />
                            </div>
                        )}
                    </div>

                    <div className='flex items-baseline justify-between gap-2 border-t border-border pt-3'>
                        <div>
                            <span className='text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>
                                {t('save.estimatedSize')}
                            </span>
                            <p className='mt-1 font-mono text-lg leading-none'>{estimatedLabel}</p>
                        </div>
                        <span className='font-mono text-[9px] text-muted-foreground'>{formatLabel}</span>
                    </div>

                    {hasExportError && <p className='text-[10px] leading-4 text-scan'>{t('errors.saveFailed')}</p>}

                    {isMobileShare ? (
                        <>
                            <Button size='lg' className='w-full' onClick={() => void handleShare()} disabled={isDownloadDisabled}>
                                {isExporting ? <Loader2 className='size-3.5 animate-spin' /> : <Share2 className='size-3.5' />}
                                {t('save.saveToPhotos')}
                            </Button>
                            <Button variant='outline' size='lg' className='w-full' onClick={handleDownload} disabled={isDownloadDisabled}>
                                <Download className='size-3.5' />
                                {t('save.downloadFile')}
                            </Button>
                            <p className='text-center text-[9px] leading-4 text-muted-foreground'>{t('save.shareHint')}</p>
                        </>
                    ) : (
                        <>
                            <Button size='lg' className='w-full' onClick={handleDownload} disabled={isDownloadDisabled}>
                                {isExporting ? <Loader2 className='size-3.5 animate-spin' /> : <Download className='size-3.5' />}
                                {t('save.download', { format: formatLabel })}
                            </Button>
                            {isShareAvailable && (
                                <Button
                                    variant='outline'
                                    size='sm'
                                    className='w-full'
                                    onClick={() => void handleShare()}
                                    disabled={isDownloadDisabled}>
                                    <Share2 className='size-3.5' />
                                    {t('save.share')}
                                </Button>
                            )}
                            <p className='text-center text-[9px] leading-4 text-muted-foreground'>{t('save.localNote')}</p>
                        </>
                    )}

                    <details className='group border-t border-border pt-2'>
                        <summary className='flex cursor-pointer list-none items-center justify-between py-1 text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase [&::-webkit-details-marker]:hidden'>
                            <span className='inline-flex items-center gap-1.5'>
                                <span className={cn('size-1', hasAdvanced ? 'bg-scan' : 'bg-border')} />
                                {t('save.advanced')}
                            </span>
                            <ChevronDown className='size-3 transition-transform group-open:rotate-180' />
                        </summary>

                        <div className='pt-2'>
                            <div
                                role='tablist'
                                aria-label={t('save.adjustments')}
                                className='grid grid-cols-4 gap-px overflow-hidden rounded-[2px] border border-border bg-border'>
                                {ADJUSTMENT_TABS.map((tab) => (
                                    <button
                                        key={tab.value}
                                        type='button'
                                        role='tab'
                                        id={`adjust-tab-${tab.value}`}
                                        aria-selected={activeAdjustmentTab === tab.value}
                                        aria-controls='adjustment-panel'
                                        onClick={() => setActiveAdjustmentTab(tab.value)}
                                        className={cn(
                                            'h-7 px-0.5 text-[8px] font-medium tracking-[0.02em] whitespace-nowrap uppercase transition-colors',
                                            activeAdjustmentTab === tab.value
                                                ? 'bg-foreground text-background'
                                                : 'bg-background text-muted-foreground hover:bg-muted hover:text-foreground',
                                        )}>
                                        {t(tab.labelKey)}
                                    </button>
                                ))}
                            </div>

                            <div role='tabpanel' id='adjustment-panel' aria-labelledby={`adjust-tab-${activeAdjustmentTab}`} className='pt-3'>
                                <div className='mb-2 flex items-center justify-between gap-2'>
                                    <span className='text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>
                                        {t(activeAdjustmentTabInfo.labelKey)}
                                    </span>
                                    <button
                                        type='button'
                                        onClick={handleResetTab}
                                        disabled={!hasActiveTabAdjustments}
                                        className='inline-flex items-center gap-1 text-[9px] tracking-[0.06em] text-muted-foreground uppercase transition-colors hover:text-foreground disabled:opacity-40'>
                                        <RotateCcw className='size-2.5' />
                                        {t('save.resetTab')}
                                    </button>
                                </div>

                                {activeAdjustmentTab === 'output' && (
                                    <div className='space-y-3'>
                                        <div>
                                            <span className='mb-1 block text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>
                                                {t('save.customWidth')}
                                            </span>
                                            <input
                                                type='number'
                                                inputMode='numeric'
                                                min={MIN_EXPORT_WIDTH}
                                                max={rotatedSize?.width}
                                                value={customWidth}
                                                onChange={handleCustomWidthChange}
                                                placeholder={t('save.auto')}
                                                disabled={!result}
                                                className='h-8 w-full rounded-[2px] border border-border bg-transparent px-2 font-mono text-[11px] text-foreground outline-none placeholder:text-muted-foreground focus:border-foreground disabled:opacity-40'
                                            />
                                            <p className='mt-1 text-[9px] leading-3 text-muted-foreground'>
                                                {t('save.customWidthHint', { max: rotatedSize?.width ?? 0 })}
                                            </p>
                                        </div>

                                        <div>
                                            <span className='mb-1 block text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>
                                                {t('save.rotation')}
                                            </span>
                                            <div className='grid grid-cols-4 overflow-hidden rounded-[2px] border border-border'>
                                                {ROTATIONS.map((degrees) => (
                                                    <button
                                                        key={degrees}
                                                        type='button'
                                                        aria-pressed={rotation === degrees}
                                                        disabled={!result}
                                                        onClick={() => setRotation(degrees)}
                                                        className={cn(
                                                            'h-7 border-r border-border font-mono text-[10px] transition-colors last:border-r-0 disabled:opacity-40',
                                                            rotation === degrees
                                                                ? 'bg-foreground text-background'
                                                                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                                        )}>
                                                        {degrees}°
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <span className='mb-1 block text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>
                                                {t('save.flip')}
                                            </span>
                                            <div className='grid grid-cols-2 gap-1'>
                                                <button
                                                    type='button'
                                                    aria-pressed={flipX}
                                                    disabled={!result}
                                                    onClick={() => setFlipX((value) => !value)}
                                                    className={cn(
                                                        'flex h-7 items-center justify-center gap-1 rounded-[2px] border text-[10px] transition-colors disabled:opacity-40',
                                                        flipX
                                                            ? 'border-foreground bg-foreground text-background'
                                                            : 'border-border text-muted-foreground hover:text-foreground',
                                                    )}>
                                                    <FlipHorizontal2 className='size-3' />
                                                    {t('save.flipHorizontal')}
                                                </button>
                                                <button
                                                    type='button'
                                                    aria-pressed={flipY}
                                                    disabled={!result}
                                                    onClick={() => setFlipY((value) => !value)}
                                                    className={cn(
                                                        'flex h-7 items-center justify-center gap-1 rounded-[2px] border text-[10px] transition-colors disabled:opacity-40',
                                                        flipY
                                                            ? 'border-foreground bg-foreground text-background'
                                                            : 'border-border text-muted-foreground hover:text-foreground',
                                                    )}>
                                                    <FlipVertical2 className='size-3' />
                                                    {t('save.flipVertical')}
                                                </button>
                                            </div>
                                        </div>

                                        <div>
                                            <span className='mb-1 block text-[9px] font-medium tracking-[0.12em] text-muted-foreground uppercase'>
                                                {t('save.fileName')}
                                            </span>
                                            <div className='flex items-center rounded-[2px] border border-border focus-within:border-foreground'>
                                                <input
                                                    type='text'
                                                    value={fileName}
                                                    onChange={handleFileNameChange}
                                                    placeholder={defaultBase}
                                                    disabled={!result}
                                                    className='h-8 min-w-0 flex-1 bg-transparent px-2 font-mono text-[11px] text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-40'
                                                />
                                                <span className='border-l border-border px-2 font-mono text-[10px] text-muted-foreground'>
                                                    .{format === 'jpeg' ? 'jpg' : 'png'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeAdjustmentTab === 'curve' && (
                                    <CurvePanel
                                        curves={curves}
                                        channel={activeCurveChannel}
                                        mode={curveMode}
                                        parametric={parametric}
                                        onChannelChange={setActiveCurveChannel}
                                        onModeChange={setCurveMode}
                                        onChange={handleCurveChange}
                                        onParametricChange={handleParametricChange}
                                    />
                                )}

                                {activeAdjustmentTab === 'mixer' && (
                                    <MixerPanel
                                        mixer={mixer}
                                        range={activeMixerRange}
                                        onRangeChange={setActiveMixerRange}
                                        onChange={handleMixerChange}
                                    />
                                )}

                                {activeAdjustmentTab === 'selective' && (
                                    <SelectivePanel
                                        selective={selective}
                                        range={activeSelectiveRange}
                                        mode={selectiveMode}
                                        onRangeChange={setActiveSelectiveRange}
                                        onModeChange={setSelectiveMode}
                                        onChange={handleSelectiveChange}
                                    />
                                )}

                                {isControlTab(activeAdjustmentTab) && (
                                    <div className='space-y-3'>
                                        {ADJUSTMENT_CONTROLS[activeAdjustmentTab].map((control) => (
                                            <AdjustmentSlider
                                                key={control.key}
                                                label={t(control.labelKey)}
                                                value={adjustments[control.key]}
                                                min={control.min}
                                                max={control.max}
                                                step={control.step}
                                                display={formatAdjustmentValue(control.key, adjustments[control.key])}
                                                onChange={(value) => handleAdjustmentChange(control.key, value)}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>

                            <Button variant='ghost' size='sm' onClick={handleResetAll} disabled={!hasAdvanced} className='mt-2'>
                                <RotateCcw className='size-3' />
                                {t('save.resetAll')}
                            </Button>
                        </div>
                    </details>
                </div>
            </div>
        </aside>
    )
}

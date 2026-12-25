'use client'

import { useState } from 'react'
import { clamp } from '@shared/lib/math'
import { JPEG_QUALITY, type ExportFormat } from '@shared/scan-cropper/constants/scanner'
import {
    DEFAULT_COLOR_ADJUSTMENTS,
    DEFAULT_COLOR_MIXER_ADJUSTMENTS,
    DEFAULT_CURVE_ADJUSTMENTS,
    DEFAULT_PARAMETRIC_ADJUSTMENTS,
    DEFAULT_SELECTIVE_ADJUSTMENTS,
    isDefaultColorMixer,
    isDefaultCurveAdjustments,
    isDefaultParametricAdjustments,
    isDefaultSelectiveColor,
    type ColorPipeline,
} from '@shared/scan-cropper/lib/color-adjustments'
import { buildDefaultExportBase, buildExportFileName } from '@shared/scan-cropper/lib/export-file-name'
import { fitToWidth, getRotatedSize, type ImageSize } from '@shared/scan-cropper/lib/export-image'
import {
    ADJUSTMENT_CONTROLS,
    ADJUSTMENT_TABS,
    MIN_EXPORT_WIDTH,
    type AdjustmentControlTab,
    type AdjustmentTab,
    type OutputSettings,
} from '@features/scan-cropper/save-panel/adjustment-controls'

const RESOLUTION_SCALE = { 'original': 1, '75': 0.75, '50': 0.5, '25': 0.25 } as const

export type ResolutionPreset = keyof typeof RESOLUTION_SCALE

export type SaveSettings = {
    format: ExportFormat
    qualityPercent: number
    resolution: ResolutionPreset
    output: Omit<OutputSettings, 'fileName'>
    pipeline: Required<ColorPipeline>
}

const DEFAULT_OUTPUT: SaveSettings['output'] = { rotation: 0, flipX: false, flipY: false, customWidth: '' }

export const DEFAULT_SAVE_SETTINGS: SaveSettings = {
    format: 'png',
    qualityPercent: Math.round(JPEG_QUALITY * 100),
    resolution: 'original',
    output: DEFAULT_OUTPUT,
    pipeline: {
        adjustments: DEFAULT_COLOR_ADJUSTMENTS,
        curves: DEFAULT_CURVE_ADJUSTMENTS,
        curveMode: 'points',
        parametric: DEFAULT_PARAMETRIC_ADJUSTMENTS,
        mixer: DEFAULT_COLOR_MIXER_ADJUSTMENTS,
        selective: DEFAULT_SELECTIVE_ADJUSTMENTS,
        selectiveMode: 'relative',
    },
}

export const isControlTab = (tab: AdjustmentTab): tab is AdjustmentControlTab => tab in ADJUSTMENT_CONTROLS

export const getOutputSize = (image: ImageSize, { output, resolution }: SaveSettings) => {
    const rotatedSize = getRotatedSize(image.width, image.height, output.rotation)
    const customWidth = Number(output.customWidth)
    const targetWidth = Number.isFinite(customWidth) && customWidth > 0 ? customWidth : rotatedSize.width * RESOLUTION_SCALE[resolution]
    const minWidth = Math.min(MIN_EXPORT_WIDTH, rotatedSize.width)

    return fitToWidth(rotatedSize, clamp(Math.round(targetWidth), minWidth, rotatedSize.width))
}

const isTabChanged = (tab: AdjustmentTab, { output, pipeline }: SaveSettings, fileName: string) => {
    if (tab === 'output') {
        return output.rotation !== 0 || output.flipX || output.flipY || output.customWidth.trim() !== '' || fileName.trim() !== ''
    }
    if (tab === 'curve') {
        return pipeline.curveMode === 'points' ? !isDefaultCurveAdjustments(pipeline.curves) : !isDefaultParametricAdjustments(pipeline.parametric)
    }
    if (tab === 'mixer') return !isDefaultColorMixer(pipeline.mixer)
    if (tab === 'selective') return !isDefaultSelectiveColor(pipeline.selective)

    return ADJUSTMENT_CONTROLS[tab].some(({ key }) => pipeline.adjustments[key] !== DEFAULT_COLOR_ADJUSTMENTS[key])
}

const resetPipelineTab = (tab: Exclude<AdjustmentTab, 'output'>, { adjustments }: SaveSettings['pipeline']): ColorPipeline => {
    if (tab === 'curve') return { curves: DEFAULT_CURVE_ADJUSTMENTS, parametric: DEFAULT_PARAMETRIC_ADJUSTMENTS }
    if (tab === 'mixer') return { mixer: DEFAULT_COLOR_MIXER_ADJUSTMENTS }
    if (tab === 'selective') return { selective: DEFAULT_SELECTIVE_ADJUSTMENTS }

    const defaults = Object.fromEntries(ADJUSTMENT_CONTROLS[tab].map(({ key }) => [key, DEFAULT_COLOR_ADJUSTMENTS[key]]))
    return { adjustments: { ...adjustments, ...defaults } }
}

export const useSaveSettings = (sourceFileName: string) => {
    const [settings, setSettings] = useState(DEFAULT_SAVE_SETTINGS)
    const [fileNameEdit, setFileNameEdit] = useState({ sourceFileName, value: '' })
    const [activeTab, setActiveTab] = useState<AdjustmentTab>('light')

    const fileName = fileNameEdit.sourceFileName === sourceFileName ? fileNameEdit.value : ''
    const defaultFileName = buildDefaultExportBase(sourceFileName)
    const exportFileName = buildExportFileName(fileName.trim() || defaultFileName, settings.format)
    const changedTabs = ADJUSTMENT_TABS.map(({ value }) => value).filter((tab) => isTabChanged(tab, settings, fileName))

    const updateSettings = (changes: Partial<SaveSettings>) => setSettings((previous) => ({ ...previous, ...changes }))

    const updateOutput = ({ fileName: nextFileName, ...changes }: Partial<OutputSettings>) => {
        if (nextFileName !== undefined) setFileNameEdit({ sourceFileName, value: nextFileName })
        if (Object.keys(changes).length > 0) setSettings((previous) => ({ ...previous, output: { ...previous.output, ...changes } }))
    }

    const updatePipeline = (getChanges: (pipeline: SaveSettings['pipeline']) => ColorPipeline) =>
        setSettings((previous) => ({ ...previous, pipeline: { ...previous.pipeline, ...getChanges(previous.pipeline) } }))

    const setResolution = (resolution: ResolutionPreset) =>
        setSettings((previous) => ({ ...previous, resolution, output: { ...previous.output, customWidth: '' } }))

    const resetTab = (tab: AdjustmentTab) => {
        if (tab === 'output') updateOutput({ ...DEFAULT_OUTPUT, fileName: '' })
        else updatePipeline((pipeline) => resetPipelineTab(tab, pipeline))
    }

    const resetAll = () => ADJUSTMENT_TABS.forEach(({ value }) => resetTab(value))

    return {
        settings,
        fileName,
        defaultFileName,
        exportFileName,
        activeTab,
        changedTabs,
        setActiveTab,
        setResolution,
        updateSettings,
        updateOutput,
        updatePipeline,
        resetTab,
        resetAll,
    }
}

export type SaveSettingsState = ReturnType<typeof useSaveSettings>

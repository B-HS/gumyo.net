'use client'

import { useEffect, useRef, useState } from 'react'
import { applyColorAdjustments } from '@shared/scan-cropper/lib/adjust-rgba'
import { canvasToBlob, imageToCanvas } from '@shared/scan-cropper/lib/canvas-image'
import { drawTransformedImage, getPreviewSize, type ImageSize } from '@shared/scan-cropper/lib/export-image'
import type { ScanResult } from '@shared/scan-cropper/lib/image.type'
import { getOutputSize, type SaveSettings } from '@features/scan-cropper/save-panel/use-save-settings'

type ExportState = { result: ScanResult; settings: SaveSettings; blob: Blob | null }

const EXPORT_DEBOUNCE_MS = 160
const PREVIEW_PAINT_DELAY_MS = 30
const PREVIEW_MAX_EDGE = 900

const drawExport = (target: HTMLCanvasElement, source: HTMLCanvasElement, size: ImageSize, { output, pipeline }: SaveSettings) => {
    target.width = size.width
    target.height = size.height
    const context = target.getContext('2d')
    if (!context) throw new Error('canvas-context-failed')

    drawTransformedImage(context, source, source.width, source.height, output, size.width, size.height)
    applyColorAdjustments(context, size.width, size.height, pipeline)
}

/**
 * Draws the preview first and encodes the full-size file after the browser had time to paint it. `blob` is null until the file for the current result and settings is ready.
 */
export const useExportImage = (result: ScanResult | null, settings: SaveSettings) => {
    const previewRef = useRef<HTMLCanvasElement>(null)
    const [exportState, setExportState] = useState<ExportState | null>(null)

    const currentExport = exportState?.result === result && exportState?.settings === settings ? exportState : null

    useEffect(() => {
        if (!result) return

        let isCancelled = false

        const finish = (blob: Blob | null) => {
            if (!isCancelled) setExportState({ result, settings, blob })
        }

        const exportImage = async () => {
            try {
                const source = imageToCanvas(result.image)
                const size = getOutputSize(result.image, settings)
                if (previewRef.current) drawExport(previewRef.current, source, getPreviewSize(size, PREVIEW_MAX_EDGE), settings)

                await new Promise<void>((resolve) => window.setTimeout(resolve, PREVIEW_PAINT_DELAY_MS))
                if (isCancelled) return

                const canvas = document.createElement('canvas')
                drawExport(canvas, source, size, settings)
                finish(await canvasToBlob(canvas, settings.format, settings.qualityPercent / 100))
            } catch {
                finish(null)
            }
        }

        const timer = window.setTimeout(() => void exportImage(), EXPORT_DEBOUNCE_MS)

        return () => {
            isCancelled = true
            window.clearTimeout(timer)
        }
    }, [result, settings])

    return {
        previewRef,
        blob: currentExport?.blob ?? null,
        isExporting: result !== null && currentExport === null,
        hasError: currentExport !== null && currentExport.blob === null,
    }
}

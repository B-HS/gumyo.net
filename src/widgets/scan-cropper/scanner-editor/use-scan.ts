'use client'

import { useEffect, useRef, useState } from 'react'
import { INITIAL_INSET_RATIO, type ScanMode } from '@shared/scan-cropper/constants/scanner'
import { readCanvasImage } from '@shared/scan-cropper/lib/canvas-image'
import type { Point } from '@shared/lib/document-scan/geometry'
import type { LoadedImage, ScanResult } from '@shared/scan-cropper/lib/image.type'
import { scanImage } from '@shared/scan-cropper/lib/scan'

type UseScanOptions = {
    photo: LoadedImage
    mode: ScanMode
    isPhotoLoading: boolean
    onError: (error: unknown) => void
}

type PhotoEdit = {
    photo: LoadedImage
    points: Point[]
    scan: { result: ScanResult; points: Point[] } | null
}

const SCAN_PAINT_DELAY_MS = 30

const createInitialPoints = ({ width, height }: LoadedImage): Point[] => {
    const inset = Math.max(1, Math.round(Math.min(width, height) * INITIAL_INSET_RATIO))
    const right = width - inset - 1
    const bottom = height - inset - 1

    return [
        { x: inset, y: inset },
        { x: right, y: inset },
        { x: right, y: bottom },
        { x: inset, y: bottom },
    ]
}

const createPhotoEdit = (photo: LoadedImage): PhotoEdit => ({ photo, points: createInitialPoints(photo), scan: null })

const hasSamePoints = (left: Point[], right: Point[]) => left.every(({ x, y }, index) => x === right[index].x && y === right[index].y)

export const useScan = ({ photo, mode, isPhotoLoading, onError }: UseScanOptions) => {
    const scanIdRef = useRef(0)
    const [savedEdit, setSavedEdit] = useState(() => createPhotoEdit(photo))
    const [scanningPhoto, setScanningPhoto] = useState<LoadedImage | null>(null)

    const { points, scan } = savedEdit.photo === photo ? savedEdit : createPhotoEdit(photo)
    const isScanning = scanningPhoto === photo
    const isStale = scan !== null && (scan.result.mode !== mode || !hasSamePoints(scan.points, points))

    const updateEdit = (change: Partial<Omit<PhotoEdit, 'photo'>>) =>
        setSavedEdit((previous) => ({ ...(previous.photo === photo ? previous : createPhotoEdit(photo)), ...change }))

    const setPoints = (nextPoints: Point[]) => updateEdit({ points: nextPoints })

    const resetPoints = () => setPoints(createInitialPoints(photo))

    const runScan = async (scanMode = mode) => {
        if (isPhotoLoading || isScanning) return

        const scanId = scanIdRef.current + 1
        scanIdRef.current = scanId
        setScanningPhoto(photo)
        await new Promise<void>((resolve) => window.setTimeout(resolve, SCAN_PAINT_DELAY_MS))
        if (scanIdRef.current !== scanId) return

        try {
            const image = scanImage(readCanvasImage(photo.canvas), points, scanMode)
            updateEdit({ scan: { result: { image, mode: scanMode, version: scanId }, points } })
        } catch (error) {
            onError(error)
        }

        setScanningPhoto(null)
    }

    useEffect(
        () => () => {
            scanIdRef.current += 1
        },
        [photo],
    )

    return { points, setPoints, resetPoints, result: scan?.result ?? null, isScanning, isStale, runScan }
}

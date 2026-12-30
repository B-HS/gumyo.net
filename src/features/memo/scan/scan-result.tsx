'use client'

import { type FC, useEffect, useRef } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { renderScanPage, type ScanPage } from '@features/memo/scan/scan-page'

type ScanResultProps = { page: ScanPage; label: string; side: number; className?: string }

/** A page the way it will be in the file, but smaller. */
export const ScanResult: FC<ScanResultProps> = ({ page, label, side, className }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        if (canvas === null) return
        const result = renderScanPage(page, side)
        canvas.width = result.width
        canvas.height = result.height
        canvas.getContext('2d')?.drawImage(result, 0, 0)
    }, [page, side])

    return <canvas ref={canvasRef} role='img' aria-label={label} className={cn('block border border-border bg-white', className)} />
}

'use client'

import { RotateCcw, ScanLine } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { SCAN_MODES, type ScanMode } from '@shared/scan-cropper/constants/scanner'
import { SCAN_MODE_KEY } from '@shared/scan-cropper/i18n/scan-mode-keys'
import { BarButton } from '@shared/ui/bar-button'
import { SegmentedControl } from '@shared/ui/segmented-control'

type ScannerToolbarProps = {
    fileName: string
    sizeLabel: string
    mode: ScanMode
    isPhotoLoading: boolean
    isScanning: boolean
    isStale: boolean
    onModeChange: (mode: ScanMode) => void
    onReset: () => void
    onScan: () => void
}

export const ScannerToolbar: FC<ScannerToolbarProps> = ({
    fileName,
    sizeLabel,
    mode,
    isPhotoLoading,
    isScanning,
    isStale,
    onModeChange,
    onReset,
    onScan,
}) => {
    const t = useTranslations()

    return (
        <div className='flex shrink-0 flex-col border-b border-border bg-card lg:h-sub-bar lg:flex-row lg:items-stretch lg:justify-between'>
            <div className='flex h-9 min-w-0 items-center gap-2.5 px-3.5 font-mono text-2xs max-lg:border-b max-lg:border-border lg:h-auto lg:flex-1'>
                <span className='min-w-0 truncate leading-normal'>{fileName}</span>
                <span className='shrink-0 text-muted-foreground tabular-nums max-sm:hidden'>{sizeLabel}</span>
            </div>
            <div className='flex h-[calc(var(--sp-dim-sub-bar-height)-1px)] shrink-0 items-stretch lg:h-auto'>
                <SegmentedControl
                    aria-label={t('editor.modeLabel')}
                    variant='flush'
                    options={SCAN_MODES.map((value) => ({ value, label: t(SCAN_MODE_KEY[value]) }))}
                    value={mode}
                    onChange={onModeChange}
                    disabled={isPhotoLoading}
                    className='max-lg:flex-1 max-lg:border-s-0'
                    itemClassName='max-lg:flex-1 lg:min-w-14'
                />
                <BarButton label={t('editor.reset')} icon={<RotateCcw />} isCollapsible isBlocked={isPhotoLoading} onClick={onReset} />
                <BarButton
                    label={t(isStale ? 'editor.scanAgain' : 'editor.scan')}
                    icon={<ScanLine />}
                    tone='primary'
                    isBusy={isScanning || isPhotoLoading}
                    onClick={onScan}
                />
            </div>
        </div>
    )
}

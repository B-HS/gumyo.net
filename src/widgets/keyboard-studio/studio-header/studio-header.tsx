'use client'

import { ChevronDown, Copy, Download, Link2, Upload } from 'lucide-react'
import { type FC, useRef } from 'react'
import { toast } from 'sonner'
import { formatKleJson } from '@entities/keyboard-studio/kle/format'
import { parseKleText } from '@entities/keyboard-studio/kle/parse'
import { KLE_PRESETS, type KlePreset } from '@entities/keyboard-studio/kle/presets'
import { encodeShareFragment, SHARE_FRAGMENT_PREFIX } from '@entities/keyboard-studio/kle/share-link'
import { getSiteConfig } from '@shared/constants/site'
import { copyText } from '@shared/lib/copy-text'
import { downloadBlob } from '@shared/lib/download-blob'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BrandLink } from '@shared/ui/brand-link'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { SiteHeader } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'

type StudioHeaderProps = {
    rawJson: string
    onLoadRaw: (nextJson: string) => { ok: boolean }
}

const SHORT_NAME = 'Studio'
const LAYOUT_FILE_NAME = 'layout.json'
const LAYOUT_MIME_TYPE = 'application/json'
const CLIPBOARD_ERROR = 'Clipboard is unavailable'
const THEME_LABELS = { system: 'System', light: 'Light', dark: 'Dark', action: 'Theme: {current}. Switch to {next}' }

export const StudioHeader: FC<StudioHeaderProps> = ({ rawJson, onLoadRaw }) => {
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleSelectPreset = ({ name, raw }: KlePreset) => {
        onLoadRaw(formatKleJson(raw))
        toast.success('Preset loaded', { description: name })
    }

    const handleImportFile = async ([file]: File[]) => {
        if (!file) return

        const text = await file.text().catch(() => null)
        if (text === null) {
            toast.error('Could not read the file', { description: file.name })
            return
        }

        if (onLoadRaw(text).ok) toast.success('Layout imported', { description: file.name })
        else toast.error('Layout opened with errors', { description: file.name })
    }

    const handleDownloadJson = () => {
        downloadBlob(new Blob([rawJson], { type: LAYOUT_MIME_TYPE }), LAYOUT_FILE_NAME)
        toast.success('Downloaded', { description: LAYOUT_FILE_NAME })
    }

    const handleCopyJson = () => copyText(rawJson, { success: 'Copied JSON to clipboard', error: CLIPBOARD_ERROR })

    const handleCopyShareLink = async () => {
        const parsed = parseKleText(rawJson)
        if (!parsed.ok) {
            toast.error('Cannot share an invalid layout')
            return
        }

        const { origin, pathname } = window.location
        await copyText(`${origin}${pathname}${SHARE_FRAGMENT_PREFIX}${encodeShareFragment(parsed.keyboard)}`, {
            success: 'Copied share link to clipboard',
            error: CLIPBOARD_ERROR,
        })
    }

    return (
        <SiteHeader
            brand={
                <h1 className='flex shrink-0'>
                    <BrandLink name={getSiteConfig('keyboard-studio').name} shortName={SHORT_NAME} />
                </h1>
            }
            end={
                <>
                    <ActionMenu
                        trigger={<BarButton label='Load preset' trailing={<ChevronDown />} className='w-28 sm:w-36' />}
                        items={KLE_PRESETS.map((preset) => ({ key: preset.id, label: preset.name, onSelect: () => handleSelectPreset(preset) }))}
                    />
                    <FilePickerInput ref={fileInputRef} accept='.json,application/json' aria-label='Layout file' onSelect={handleImportFile} />
                    <BarButton label='Import' icon={<Upload />} isCollapsible onClick={() => fileInputRef.current?.click()} />
                    <ActionMenu
                        trigger={<BarButton label='Export' icon={<Download />} trailing={<ChevronDown />} isCollapsible />}
                        contentClassName='min-w-52'
                        items={[
                            {
                                key: 'download',
                                label: 'Download layout .json',
                                icon: <Download className='size-3.5' />,
                                onSelect: handleDownloadJson,
                            },
                            { key: 'copy-json', label: 'Copy JSON to clipboard', icon: <Copy className='size-3.5' />, onSelect: handleCopyJson },
                            { key: 'copy-link', label: 'Copy share link', icon: <Link2 className='size-3.5' />, onSelect: handleCopyShareLink },
                        ]}
                    />
                    <ThemeButton labels={THEME_LABELS} />
                </>
            }
        />
    )
}

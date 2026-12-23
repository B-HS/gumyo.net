'use client'

import { useRef, useState, type ChangeEvent, type FC } from 'react'
import { ChevronDown, Copy, Download, Link2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { formatKleJson } from '@entities/kle/format'
import { parseKleText } from '@entities/kle/parse'
import { KLE_PRESETS } from '@entities/kle/presets'
import { encodeShareFragment, SHARE_FRAGMENT_PREFIX } from '@entities/kle/share-link'
import { downloadTextFile } from '@lib/download'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@sharpening/core/components/select'
import { ThemeChanger } from '@features/theme/theme-changer'

const LAYOUT_FILE_NAME = 'layout.json'
const LAYOUT_MIME_TYPE = 'application/json'

type StudioHeaderProps = {
    rawJson: string
    onLoadRaw: (nextJson: string) => void
}

export const StudioHeader: FC<StudioHeaderProps> = ({ rawJson, onLoadRaw }) => {
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [presetId, setPresetId] = useState('')

    const handleSelectPreset = (id: string) => {
        const preset = KLE_PRESETS.find((entry) => entry.id === id)
        if (!preset) return
        onLoadRaw(formatKleJson(preset.raw))
        setPresetId('')
        toast.success('Preset loaded', { description: preset.name })
    }

    const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        const text = await file.text()
        onLoadRaw(text)
        toast.success('Layout imported', { description: file.name })
    }

    const handleDownloadJson = () => {
        downloadTextFile(LAYOUT_FILE_NAME, rawJson, LAYOUT_MIME_TYPE)
        toast.success('Downloaded', { description: LAYOUT_FILE_NAME })
    }

    const handleCopyJson = async () => {
        try {
            await navigator.clipboard.writeText(rawJson)
            toast.success('Copied JSON to clipboard')
        } catch {
            toast.error('Clipboard is unavailable')
        }
    }

    const handleCopyShareLink = async () => {
        const parsed = parseKleText(rawJson)
        if (!parsed.ok) {
            toast.error('Cannot share an invalid layout')
            return
        }
        const shareUrl = `${window.location.origin}${window.location.pathname}${SHARE_FRAGMENT_PREFIX}${encodeShareFragment(parsed.keyboard)}`
        try {
            await navigator.clipboard.writeText(shareUrl)
            toast.success('Copied share link to clipboard')
        } catch {
            toast.error('Clipboard is unavailable')
        }
    }

    return (
        <header className='flex h-header-mobile shrink-0 items-stretch justify-between overflow-x-auto overflow-y-hidden border-b border-border bg-background md:h-header'>
            <h1 className='flex shrink-0 items-center border-e border-border px-3 text-sm font-semibold tracking-tight'>Keyboard Studio</h1>

            <div className='flex shrink-0 border-s border-border [&>button+button]:border-s [&>button]:border-border'>
                <Select value={presetId} onValueChange={handleSelectPreset}>
                    <SelectTrigger
                        aria-label='Load preset'
                        className='h-full w-36 rounded-none border-y-0 border-s-0 px-3 whitespace-nowrap max-sm:w-28 focus-visible:ring-1 [&>span]:truncate focus-visible:ring-ring focus-visible:ring-inset'>
                        <SelectValue placeholder='Load preset...' />
                    </SelectTrigger>
                    <SelectContent align='end'>
                        {KLE_PRESETS.map((preset) => (
                            <SelectItem key={preset.id} value={preset.id}>
                                {preset.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <input ref={fileInputRef} type='file' accept='.json,application/json' className='hidden' onChange={handleImportFile} />
                <Button variant='ghost' size='bar' onClick={() => fileInputRef.current?.click()}>
                    <Upload />
                    <span className='max-sm:sr-only'>Import</span>
                </Button>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant='ghost' size='bar'>
                            <Download />
                            <span className='max-sm:sr-only'>Export</span>
                            <ChevronDown className='text-muted-foreground' />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end' className='min-w-52'>
                        <DropdownMenuItem onSelect={handleDownloadJson}>
                            <Download className='size-3.5' />
                            Download layout .json
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={handleCopyJson}>
                            <Copy className='size-3.5' />
                            Copy JSON to clipboard
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={handleCopyShareLink}>
                            <Link2 className='size-3.5' />
                            Copy share link
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                <ThemeChanger />
            </div>
        </header>
    )
}

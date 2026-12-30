'use client'

import { Copy } from 'lucide-react'
import type { FC } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
import { cn } from '@sharpening/core/lib/cn'
import type { ImageFormat } from '@entities/badge/badge-image/badge-image-path'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { buildBadgeOutput, OUTPUT_FORMATS, type OutputFormat } from '@entities/badge/badge-set/build-badge-output'
import { describeFormatProblems, type FormatProblem } from '@entities/badge/badge-set/describe-format-problems'
import { copyText } from '@shared/lib/copy-text'
import { BarButton } from '@shared/ui/bar-button'
import { OptionSelect, type OptionSelectOption } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type BadgeOutputProps = {
    badges: readonly Badge[]
    outputFormat: OutputFormat
    imageFormat: ImageFormat
    onOutputFormatChange: (format: OutputFormat) => void
    onImageFormatChange: (format: ImageFormat) => void
}

const OUTPUT_LABEL = { markdown: 'Markdown', html: 'HTML', url: 'URL' } as const satisfies Record<OutputFormat, string>

const IMAGE_FORMAT_OPTIONS = [
    { value: 'svg', label: 'SVG, sharp at any size' },
    { value: 'png-1', label: 'PNG 1x' },
    { value: 'png-2', label: 'PNG 2x' },
    { value: 'png-3', label: 'PNG 3x' },
] as const satisfies readonly OptionSelectOption<ImageFormat>[]

const PROBLEM_CLASS = { error: 'text-destructive', advice: 'text-muted-foreground' } as const satisfies Record<FormatProblem['kind'], string>

export const BadgeOutput: FC<BadgeOutputProps> = ({ badges, outputFormat, imageFormat, onOutputFormatChange, onImageFormatChange }) => {
    const handleOutputFormatChange = (value: string) => {
        const nextFormat = OUTPUT_FORMATS.find((format) => format === value)
        if (nextFormat) onOutputFormatChange(nextFormat)
    }

    const handleCopy = () =>
        copyText(buildBadgeOutput(badges, { outputFormat, imageFormat }), {
            success: `Copied as ${OUTPUT_LABEL[outputFormat]}`,
            error: 'Could not copy the badges',
        })

    return (
        <section aria-label='Output' className='bg-card'>
            <Tabs value={outputFormat} onValueChange={handleOutputFormatChange}>
                <div className='flex h-9 items-stretch border-b border-border bg-muted/35'>
                    <TabsList aria-label='Output format' className='h-auto shrink-0 grow border-b-0 bg-transparent max-[375px]:[&>[role=tab]]:px-2.5'>
                        {OUTPUT_FORMATS.map((format) => (
                            <TabsTrigger key={format} value={format}>
                                {OUTPUT_LABEL[format]}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                    <OptionSelect
                        variant='bar'
                        aria-label='Image format'
                        options={IMAGE_FORMAT_OPTIONS}
                        value={imageFormat}
                        onValueChange={onImageFormatChange}
                        className='border-s border-e-0 max-md:w-23 max-md:min-w-0 max-md:shrink md:max-w-none max-md:[&>select]:ps-2 max-md:[&>select]:pe-5'
                    />
                    <BarButton
                        label='Copy'
                        icon={<Copy />}
                        disabled={badges.length === 0}
                        onClick={handleCopy}
                        className='max-[375px]:w-10 max-[375px]:min-w-0 max-[375px]:[&_button]:px-0 max-[375px]:[&_button>span:last-child]:hidden'
                    />
                </div>
                {OUTPUT_FORMATS.map((format) => (
                    <TabsContent key={format} value={format} tabIndex={-1} className='bg-sidebar'>
                        <ScrollFrame orientation='both' tabIndex={0} className='h-33' contentClassName='p-3'>
                            <pre className='font-mono text-xs'>{buildBadgeOutput(badges, { outputFormat: format, imageFormat })}</pre>
                        </ScrollFrame>
                    </TabsContent>
                ))}
            </Tabs>
            <div role='status' className='text-xs [&:not(:empty)]:border-t [&:not(:empty)]:border-border [&:not(:empty)]:px-3.5 [&:not(:empty)]:py-2'>
                {describeFormatProblems(badges, imageFormat).map(({ kind, message }) => (
                    <p key={message} className={cn('leading-normal', PROBLEM_CLASS[kind])}>
                        {message}
                    </p>
                ))}
            </div>
        </section>
    )
}

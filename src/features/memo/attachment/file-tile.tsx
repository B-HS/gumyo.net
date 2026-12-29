import { File, FileText, Image as ImageIcon, type LucideIcon, Mic, Pencil, ScanText, Video } from 'lucide-react'
import Image from 'next/image'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoFile, MemoFileKind } from '@entities/memo/file/file.schema'
import { MemoLink } from '@features/memo/memo-link/memo-link'

type FileTileProps = { file: MemoFile; href: string; description: string; isSelected: boolean }

const THUMBNAIL_PX = 100
const KIND_ICONS: Record<MemoFileKind, LucideIcon> = {
    image: ImageIcon,
    video: Video,
    audio: Mic,
    pdf: FileText,
    scan: ScanText,
    drawing: Pencil,
    file: File,
}

/** One file of the list of all files. A press opens the memo that it is in. */
export const FileTile: FC<FileTileProps> = ({ file: { kind, name, thumbnail }, href, description, isSelected }) => {
    const Icon = KIND_ICONS[kind]

    return (
        <MemoLink
            href={href}
            draggable={false}
            aria-current={isSelected ? 'true' : undefined}
            className={cn(
                'flex min-w-0 flex-1 flex-col transition-colors outline-none [-webkit-touch-callout:none] focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                isSelected ? 'bg-foreground/8' : 'hover:bg-muted/60',
            )}>
            <span className='grid aspect-square w-full place-items-center overflow-hidden border-b border-border bg-muted/30 text-muted-foreground'>
                {thumbnail === null ? (
                    <Icon aria-hidden='true' className='size-5' />
                ) : (
                    <Image
                        src={thumbnail}
                        alt=''
                        width={THUMBNAIL_PX}
                        height={THUMBNAIL_PX}
                        unoptimized
                        draggable={false}
                        className={cn('size-full object-cover', kind === 'drawing' && 'memo-drawing')}
                    />
                )}
            </span>
            <span className='flex min-w-0 flex-col gap-0.5 px-2 py-1.5'>
                <span className='truncate text-2xs leading-normal font-medium'>{name}</span>
                <span className='truncate text-2xs leading-normal text-muted-foreground'>{description}</span>
            </span>
        </MemoLink>
    )
}

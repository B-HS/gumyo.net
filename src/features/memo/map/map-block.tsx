'use client'

import type { NodeViewProps } from '@tiptap/react'
import { MapPin, Pencil } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { leaveBlock, takeUnfinished } from '@features/memo/body-editor/insert-unfinished'
import { readMapPlace } from '@features/memo/map/map-place'
import { createPlaceDraft, type PlaceDraft, PlaceFields } from '@features/memo/map/place-fields'
import { PlaceMap } from '@features/memo/map/place-map'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type MapBlockProps = Pick<NodeViewProps, 'node' | 'editor' | 'getPos' | 'updateAttributes' | 'deleteNode'>

/** A place in the text. A new one asks where it is by itself. */
export const MapBlock: FC<MapBlockProps> = ({ node: { attrs }, editor, getPos, updateAttributes, deleteNode }) => {
    const [draft, setDraft] = useState<PlaceDraft | null>(() => (takeUnfinished(editor, 'map') ? createPlaceDraft(null) : null))

    const t = useTranslations('memo')
    const place = readMapPlace(attrs)
    const isOpen = draft !== null

    const open = () => setDraft(createPlaceDraft(place === null ? null : { name: place.name, address: '', ...place.spot }))

    /** A map without a place shows nothing, so it goes again. */
    const close = () => {
        setDraft(null)
        const spot = draft?.spot ?? null
        if (spot === null) {
            if (place === null) deleteNode()
            return
        }
        const name = draft?.name.trim() || draft?.askedName || null
        updateAttributes({ latitude: null, longitude: null, placeId: null, ...spot, name })
    }

    const renderForm = (trigger: 'choose' | 'edit') => (
        <Popover open={isOpen} onOpenChange={(isNextOpen) => (isNextOpen ? open() : close())}>
            <PopoverTrigger asChild>
                {trigger === 'choose' ? (
                    <Button type='button' variant='outline' size='sm'>
                        <MapPin aria-hidden='true' />
                        {t('map.choosePlace')}
                    </Button>
                ) : (
                    <Button type='button' variant='ghost' size='icon-sm' aria-label={t('map.edit')} className='h-auto rounded-none print:hidden'>
                        <Pencil aria-hidden='true' />
                    </Button>
                )}
            </PopoverTrigger>
            <PopoverContent
                align={trigger === 'choose' ? 'start' : 'end'}
                aria-label={t('map.choosePlace')}
                onKeyDown={(event) => event.stopPropagation()}
                onFocusOutside={(event) => event.preventDefault()}
                className='flex max-h-(--radix-popover-content-available-height) w-80 max-w-[calc(100vw-2rem)] flex-col'>
                <ScrollFrame contentClassName='flex flex-col gap-3 p-3'>
                    <PlaceFields draft={draft ?? createPlaceDraft(null)} hasAddress={false} onChange={setDraft} />
                    <div className='flex justify-end'>
                        <Button
                            type='button'
                            size='sm'
                            onClick={() => {
                                close()
                                leaveBlock(editor, getPos)
                            }}>
                            {t('map.done')}
                        </Button>
                    </div>
                </ScrollFrame>
            </PopoverContent>
        </Popover>
    )

    if (place === null) return editor.isEditable ? renderForm('choose') : null
    return <PlaceMap place={place}>{editor.isEditable ? renderForm('edit') : null}</PlaceMap>
}

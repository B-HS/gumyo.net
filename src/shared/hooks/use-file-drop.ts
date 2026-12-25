'use client'

import { type ComponentProps, type DragEvent, useEffect, useState } from 'react'

type FileDropOptions = { onDrop: (files: File[]) => void; isDisabled?: boolean }

type DropTargetProps = Pick<ComponentProps<'div'>, 'onDragEnter' | 'onDragOver' | 'onDragLeave' | 'onDrop'>

const FILE_DRAG_TYPE = 'Files'

const hasFiles = ({ dataTransfer }: DragEvent) => dataTransfer.types.includes(FILE_DRAG_TYPE)

export const useFileDrop = ({ onDrop, isDisabled = false }: FileDropOptions) => {
    const [lastEntered, setLastEntered] = useState<EventTarget | null>(null)
    const isDragging = lastEntered !== null

    if (isDisabled && isDragging) setLastEntered(null)

    const dropTargetProps: DropTargetProps = {
        onDragEnter: (event) => {
            event.preventDefault()
            if (!isDisabled && hasFiles(event)) setLastEntered(event.nativeEvent.target)
        },
        onDragOver: (event) => {
            event.preventDefault()
            event.dataTransfer.dropEffect = isDisabled ? 'none' : 'copy'
        },
        onDragLeave: ({ nativeEvent: { target } }) => setLastEntered((current) => (current === target ? null : current)),
        onDrop: (event) => {
            event.preventDefault()
            setLastEntered(null)
            if (isDisabled || !hasFiles(event)) return

            const files = [...event.dataTransfer.files]
            if (files.length > 0) onDrop(files)
        },
    }

    useEffect(() => {
        if (!isDragging) return

        const handleWindowDragEnter = ({ target }: Event) => setLastEntered((current) => (current === target ? current : null))

        window.addEventListener('dragenter', handleWindowDragEnter)
        return () => window.removeEventListener('dragenter', handleWindowDragEnter)
    }, [isDragging])

    return { isDragging, dropTargetProps }
}

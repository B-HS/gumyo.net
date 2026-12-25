'use client'

import { useEffect } from 'react'

const FILE_DRAG_TYPE = 'Files'

/** Keeps the browser from opening a file that is dropped where nothing takes it. */
export const useBlockFileNavigation = () => {
    useEffect(() => {
        const handleFileDrag = (event: DragEvent) => {
            const { dataTransfer } = event
            if (event.defaultPrevented || !dataTransfer?.types.includes(FILE_DRAG_TYPE)) return

            event.preventDefault()
            dataTransfer.dropEffect = 'none'
        }

        window.addEventListener('dragover', handleFileDrag)
        window.addEventListener('drop', handleFileDrag)
        return () => {
            window.removeEventListener('dragover', handleFileDrag)
            window.removeEventListener('drop', handleFileDrag)
        }
    }, [])
}

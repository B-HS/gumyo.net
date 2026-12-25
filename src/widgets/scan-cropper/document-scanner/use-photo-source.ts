'use client'

import { useRef, useState } from 'react'
import type { LoadedImage } from '@shared/scan-cropper/lib/image.type'
import { loadImageFile } from '@shared/scan-cropper/lib/load-image-file'

export const usePhotoSource = ({ onError }: { onError: (error: unknown) => void }) => {
    const loadIdRef = useRef(0)
    const [photo, setPhoto] = useState<LoadedImage | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    const open = async (file: File) => {
        const loadId = loadIdRef.current + 1
        loadIdRef.current = loadId
        setIsLoading(true)

        try {
            const loaded = await loadImageFile(file)
            if (loadIdRef.current === loadId) setPhoto(loaded)
        } catch (error) {
            if (loadIdRef.current === loadId) onError(error)
        }

        if (loadIdRef.current === loadId) setIsLoading(false)
    }

    const clear = () => {
        loadIdRef.current += 1
        setPhoto(null)
        setIsLoading(false)
    }

    return { photo, isLoading, open, clear }
}

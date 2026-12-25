'use client'

import { useRef, useState } from 'react'
import type { MailboxUpload } from '@entities/mailbox/mailbox.schema'
import { useDeleteMailUpload, useUploadMailFile } from '@entities/mailbox/mailbox-upload.query'

export type AttachmentState = ReturnType<typeof useAttachments>

export const useAttachments = () => {
    const uploadIdsRef = useRef<number[]>([])
    const [attachments, setAttachments] = useState<MailboxUpload[]>([])
    const [inlineImages, setInlineImages] = useState<MailboxUpload[]>([])
    const [uploadCount, setUploadCount] = useState(0)
    const { mutateAsync: uploadFile } = useUploadMailFile()
    const { mutate: deleteUpload } = useDeleteMailUpload()

    const uploadTracked = async (file: File, isInline: boolean) => {
        setUploadCount((count) => count + 1)
        const upload = await uploadFile({ file, isInline }).catch(() => null)
        setUploadCount((count) => count - 1)
        if (upload) uploadIdsRef.current = [...uploadIdsRef.current, upload.id]
        return upload
    }

    const uploadAttachment = async (file: File) => {
        const upload = await uploadTracked(file, false)
        if (upload) setAttachments((prev) => [...prev, upload])
        return upload
    }

    const uploadInlineImage = async (file: File) => {
        const upload = await uploadTracked(file, true)
        if (upload) setInlineImages((prev) => [...prev, upload])
        return upload
    }

    const removeAttachment = (id: number) => {
        setAttachments((prev) => prev.filter((attachment) => attachment.id !== id))
        uploadIdsRef.current = uploadIdsRef.current.filter((uploadId) => uploadId !== id)
        deleteUpload(id)
    }

    const getInlineIdsUsedIn = (bodyHtml: string) => inlineImages.filter(({ url }) => bodyHtml.includes(url)).map(({ id }) => id)

    const getAllUploadIds = (bodyHtml?: string) => [
        ...attachments.map(({ id }) => id),
        ...(bodyHtml === undefined ? inlineImages.map(({ id }) => id) : getInlineIdsUsedIn(bodyHtml)),
    ]

    const cleanup = ({ keepInlineUsedIn }: { keepInlineUsedIn?: string } = {}) => {
        const keptIds = new Set(keepInlineUsedIn === undefined ? [] : getInlineIdsUsedIn(keepInlineUsedIn))
        uploadIdsRef.current.filter((id) => !keptIds.has(id)).forEach((id) => deleteUpload(id))
        uploadIdsRef.current = []
        setAttachments([])
        setInlineImages([])
    }

    return {
        attachments,
        inlineImages,
        isUploading: uploadCount > 0,
        uploadAttachment,
        uploadInlineImage,
        removeAttachment,
        getAllUploadIds,
        cleanup,
    }
}

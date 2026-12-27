'use client'

import { useTranslations } from 'next-intl'
import { IMAGE_FILE_ISSUE_MESSAGE } from '@entities/trip/upload/upload-issue'
import { uploadImage } from '@entities/upload/upload.api'
import { ApiError } from '@shared/api/api-error'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { getImageFileIssue } from '@shared/lib/image-file'
import { shrinkImageFile } from '@shared/lib/shrink-image-file'
import { UPLOAD_RULE, type UploadKind } from '@shared/trip/constants/upload'
import { translateError } from '@shared/trip/lib/translate-error'

/** Checks the file before it is sent and shows a toast when the check or the upload fails. */
export const useUploadImage = (kind: UploadKind) => {
    const t = useTranslations()

    return useToastMutation({
        mutationFn: async (file: File) => {
            const issue = getImageFileIssue(file, UPLOAD_RULE)
            if (issue !== null) throw new ApiError('VALIDATION_ERROR', IMAGE_FILE_ISSUE_MESSAGE[issue])
            return uploadImage(await shrinkImageFile(file), kind)
        },
        toErrorMessage: (error) => translateError(t, error),
    })
}

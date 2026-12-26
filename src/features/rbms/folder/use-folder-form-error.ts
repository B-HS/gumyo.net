'use client'

import { useTranslations } from 'next-intl'
import { FOLDER_LIMIT, isFolderFormError } from '@entities/rbms/folder/folder.schema'

/** Returns a function that puts the code of a failed folder form check into words. */
export const useFolderFormError = () => {
    const t = useTranslations('pages.folder.formError')
    const { NAME_MAX: nameMax, DESCRIPTION_MAX: descriptionMax, NOTE_MAX: noteMax } = FOLDER_LIMIT

    return (code: string | undefined) => (code !== undefined && isFolderFormError(code) ? t(code, { nameMax, descriptionMax, noteMax }) : code)
}

'use client'

import type { ChangeEvent, ComponentProps, FC } from 'react'

export type FilePickerInputProps = Omit<ComponentProps<'input'>, 'type' | 'value' | 'hidden' | 'className' | 'onChange' | 'onSelect'> & {
    onSelect: (files: File[]) => void
}

export const FilePickerInput: FC<FilePickerInputProps> = ({ onSelect, ...props }) => {
    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? [])
        event.target.value = ''
        if (files.length > 0) onSelect(files)
    }

    return <input data-slot='file-picker-input' {...props} type='file' hidden onChange={handleChange} />
}

'use client'

import { useId, useState, type FC } from 'react'
import { Input } from '@sharpening/core/components/input'
import { formatLabel } from '@sharpening/core/lib/labels'
import { createCaldavProfile } from '@features/caldav-profile-dialog/create-caldav-profile'
import { downloadBlob } from '@shared/lib/download-blob'
import { CopyButton } from '@shared/ui/copy-button'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { PasswordInput } from '@shared/ui/password-input'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type CaldavProfileDialogLabels = Record<
    | 'title'
    | 'name'
    | 'defaultName'
    | 'description'
    | 'descriptionPlaceholder'
    | 'accountDescription'
    | 'server'
    | 'copyServer'
    | 'serverCopied'
    | 'token'
    | 'showToken'
    | 'hideToken'
    | 'copyToken'
    | 'tokenCopied'
    | 'copyFailed'
    | 'cancel'
    | 'save',
    string
>

export type CaldavProfileFormProps = {
    caldavUrl: string
    token: string
    defaultName?: string | null
    labels: CaldavProfileDialogLabels
    onDone: () => void
}

const PROFILE_MIME_TYPE = 'application/x-apple-aspen-config'
const PROFILE_EXTENSION = '.mobileconfig'
const READ_ONLY_CLASS = 'text-muted-foreground'

export const CaldavProfileForm: FC<CaldavProfileFormProps> = ({ caldavUrl, token, defaultName, labels, onDone }) => {
    const [name, setName] = useState(defaultName ?? labels.defaultName)
    const [description, setDescription] = useState('')
    const id = useId()

    const profileName = name.trim()
    const profileDescription = description.trim()
    const serverAddress = new URL(caldavUrl).host
    const fieldIds = { name: `${id}-name`, description: `${id}-description`, server: `${id}-server`, token: `${id}-token` }

    const saveProfile = () => {
        const profile = createCaldavProfile({
            name: profileName,
            accountDescription: profileDescription || profileName,
            profileDescription: profileDescription || formatLabel(labels.accountDescription, { name: profileName }),
            caldavUrl,
            token,
        })
        downloadBlob(new Blob([profile], { type: PROFILE_MIME_TYPE }), `${profileName}${PROFILE_EXTENSION}`)
        onDone()
    }

    return (
        <DialogForm submitLabel={labels.save} cancelLabel={labels.cancel} canSubmit={profileName !== ''} onSubmit={saveProfile}>
            <ScrollFrame contentClassName='grid gap-4 p-4'>
                <FormField label={labels.name} htmlFor={fieldIds.name}>
                    <Input id={fieldIds.name} value={name} placeholder={labels.defaultName} onChange={(event) => setName(event.target.value)} />
                </FormField>
                <FormField label={labels.description} htmlFor={fieldIds.description}>
                    <Input
                        id={fieldIds.description}
                        value={description}
                        placeholder={labels.descriptionPlaceholder}
                        onChange={(event) => setDescription(event.target.value)}
                    />
                </FormField>
                <FormField label={labels.server} htmlFor={fieldIds.server}>
                    <div className='flex min-w-0 gap-2'>
                        <Input readOnly id={fieldIds.server} value={serverAddress} className={READ_ONLY_CLASS} />
                        <CopyButton
                            size='default'
                            text={serverAddress}
                            label={labels.copyServer}
                            messages={{ success: labels.serverCopied, error: labels.copyFailed }}
                        />
                    </div>
                </FormField>
                <FormField label={labels.token} htmlFor={fieldIds.token}>
                    <div className='flex min-w-0 gap-2'>
                        <PasswordInput
                            readOnly
                            id={fieldIds.token}
                            value={token}
                            autoComplete='off'
                            showLabel={labels.showToken}
                            hideLabel={labels.hideToken}
                            className='min-w-0 [&_input]:font-mono [&_input]:text-muted-foreground'
                        />
                        <CopyButton
                            size='default'
                            text={token}
                            label={labels.copyToken}
                            messages={{ success: labels.tokenCopied, error: labels.copyFailed }}
                        />
                    </div>
                </FormField>
            </ScrollFrame>
        </DialogForm>
    )
}

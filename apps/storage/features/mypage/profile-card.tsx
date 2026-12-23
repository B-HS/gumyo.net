'use client'

import { type ChangeEvent, useId, useState } from 'react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@sharpening/core/components/avatar'
import { Button } from '@sharpening/core/components/button'
import { Field, FieldLabel } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { Spinner } from '@sharpening/core/components/spinner'
import { updateUser } from '@entities/auth/auth-client'
import { useAuth } from '@shared/provider/auth-provider'
import { useT } from '@shared/provider/i18n-provider'

const ProfileCard = () => {
    const { user } = useAuth()
    const { t } = useT()
    const nameId = useId()
    const editId = useId()
    const [name, setName] = useState(user?.name ?? '')
    const [isPending, setIsPending] = useState(false)

    if (!user) return null

    const fallbackInitial = user.name.charAt(0).toUpperCase()
    const isDirty = name.trim() !== user.name

    const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)

    const handleSave = async () => {
        if (!isDirty || !name.trim()) return
        setIsPending(true)
        try {
            await updateUser({ name: name.trim() })
            toast.success(t.renameSuccess)
        } catch {
            toast.error(t.errorUnknown)
        } finally {
            setIsPending(false)
        }
    }

    return (
        <div className='grid flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-px lg:grid-rows-1 bg-border lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]'>
            <section aria-labelledby={nameId} className='flex flex-col items-center justify-center gap-3 bg-card p-8 text-center'>
                <Avatar className='size-16'>
                    <AvatarImage src={user.image ?? undefined} alt='' />
                    <AvatarFallback className='text-sm'>{fallbackInitial}</AvatarFallback>
                </Avatar>
                <div className='flex max-w-full min-w-0 flex-col gap-1'>
                    <h2 id={nameId} className='truncate text-sm leading-normal font-semibold'>
                        {user.name}
                    </h2>
                    <p className='truncate text-xs leading-normal text-muted-foreground'>{user.email}</p>
                </div>
            </section>
            <section aria-labelledby={editId} className='flex flex-col justify-between bg-card'>
                <div className='flex flex-col'>
                    <div className='flex flex-col gap-1 border-b border-border px-4 py-3'>
                        <h2 id={editId} className='text-sm font-semibold'>
                            {t.profileEdit}
                        </h2>
                        <p className='text-xs text-muted-foreground'>{t.profileEditDesc}</p>
                    </div>
                    <div className='grid grid-cols-1 gap-4 p-4 md:grid-cols-2'>
                        <Field>
                            <FieldLabel htmlFor='profile-name'>{t.name}</FieldLabel>
                            <Input id='profile-name' value={name} onChange={handleNameChange} />
                        </Field>
                        <Field>
                            <FieldLabel htmlFor='profile-email'>{t.email}</FieldLabel>
                            <Input id='profile-email' type='email' value={user.email} disabled />
                        </Field>
                    </div>
                </div>
                <div className='flex justify-end border-t border-border bg-muted/35 p-3'>
                    <Button onClick={handleSave} disabled={!isDirty || !name.trim() || isPending}>
                        {isPending && <Spinner label={t.loading} className='size-3.5 text-current' />}
                        {t.save}
                    </Button>
                </div>
            </section>
        </div>
    )
}

export { ProfileCard }

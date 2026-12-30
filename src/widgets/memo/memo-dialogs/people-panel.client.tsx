'use client'

import { useQuery } from '@tanstack/react-query'
import { Copy, Link2, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type FormEvent, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { FieldDescription, FieldLabel } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { accessQueryOptions } from '@entities/memo/access/access.query'
import {
    type GrantedRole,
    MEMO_ROLES,
    type MemoAccess,
    type MemoAccessRequest,
    type MemoInvite,
    type MemoMember,
} from '@entities/memo/access/access.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useAccessCommands } from '@features/memo/access/use-access-commands'
import { useAccessText } from '@features/memo/access/use-access-text'
import { useMe } from '@features/memo/database/use-me'
import { copyText } from '@shared/lib/copy-text'
import { formatLocalDate } from '@shared/lib/date'
import { createInviteHref } from '@shared/memo/lib/invite-address'
import { BusyButton } from '@shared/ui/busy-button'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { OptionSelect } from '@shared/ui/option-select'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SectionBar } from '@shared/ui/section-bar'
import { SwitchField } from '@shared/ui/switch-field'
import { UserRow } from '@shared/ui/user-row'

type PeoplePanelProps = { page: MemoPage; onLeave: () => void }

const ROW_CLASS = 'border-b border-border px-3.5 py-3'
const SKELETON_COUNT = 4
const FIRST_ROLE: GrantedRole = 'editor'
const LINK_ROLE: GrantedRole = 'viewer'

const isWiderOrSame = (role: GrantedRole, other: MemoMember['role']) => MEMO_ROLES.indexOf(role) >= MEMO_ROLES.indexOf(other)

/** Who may see a page and what they may do with it. Only those who manage it can change that. */
export const PeoplePanel: FC<PeoplePanelProps> = ({ page, onLeave }) => {
    const id = useId()
    const [email, setEmail] = useState('')
    const [role, setRole] = useState<GrantedRole>(FIRST_ROLE)
    const [linkRole, setLinkRole] = useState<GrantedRole>(LINK_ROLE)
    /** The hub tells the address of an invite only once. */
    const [address, setAddress] = useState<string | null>(null)
    /** What waits for the hub: a person, an invite, a request, or a part of the panel. */
    const [busyKey, setBusyKey] = useState<string | null>(null)

    const t = useTranslations('memo')
    const me = useMe()
    const { getRoleName, describeRole, listRoleOptions } = useAccessText()
    const { invite, changeRole, removeMember, setInheritance, removeInvite, answerRequest, leave } = useAccessCommands()
    const { data, isError, refetch } = useQuery(accessQueryOptions(page.id))

    const roleOptions = listRoleOptions(page)
    const isFolderLike = page.kind !== 'page'
    const canManage = data?.role === 'manager' || data?.role === 'owner'

    const run = async (key: string, task: () => Promise<unknown>) => {
        if (busyKey !== null) return
        setBusyKey(key)
        await task()
        setBusyKey(null)
    }

    const copyAddress = (text: string, success: string) => copyText(text, { success, error: t('publishCopyFailed') })

    const handleInvite = (key: 'email' | 'link', request: { email?: string; role: GrantedRole }) =>
        run(key, async () => {
            const created = await invite(page.id, request)
            if (created === null) return
            const inviteAddress = `${window.location.origin}${createInviteHref(created.token)}`
            setAddress(inviteAddress)
            if (key === 'email') setEmail('')
            await copyAddress(inviteAddress, t(key === 'email' ? 'share.invited' : 'share.linkMade'))
        })

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault()
        if (email.trim() !== '') void handleInvite('email', { email: email.trim(), role })
    }

    const handleLeave = () =>
        run('leave', async () => {
            if (me !== null && (await leave(page.id, me))) onLeave()
        })

    const renderInviting = () => (
        <>
            <form onSubmit={handleSubmit} className={`${ROW_CLASS} flex flex-col gap-2`}>
                <FieldLabel htmlFor={`${id}-email`} className='leading-4'>
                    {t('share.invite')}
                </FieldLabel>
                <div className='flex items-stretch gap-2 max-sm:flex-wrap'>
                    <Input
                        id={`${id}-email`}
                        type='email'
                        inputMode='email'
                        autoComplete='off'
                        value={email}
                        placeholder={t('share.email')}
                        aria-describedby={`${id}-email-hint`}
                        onChange={(event) => setEmail(event.target.value)}
                        className='min-w-0 flex-1 max-sm:basis-full'
                    />
                    <OptionSelect
                        aria-label={t('share.inviteRole')}
                        options={roleOptions}
                        value={role}
                        onValueChange={setRole}
                        className='w-32 shrink-0 max-sm:flex-1'
                    />
                    <BusyButton type='submit' size='default' isBusy={busyKey === 'email'} disabled={email.trim() === ''}>
                        {t('share.inviteSubmit')}
                    </BusyButton>
                </div>
                <FieldDescription id={`${id}-email-hint`}>{t(isFolderLike ? 'share.inviteHintFolder' : 'share.inviteHint')}</FieldDescription>
            </form>
            <div className={`${ROW_CLASS} flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-2`}>
                <div className='flex min-w-0 flex-col gap-1'>
                    <span id={`${id}-link`} className='text-xs leading-4 font-medium'>
                        {t('share.link')}
                    </span>
                    <FieldDescription>{t('share.linkHint')}</FieldDescription>
                </div>
                <div className='flex shrink-0 items-stretch gap-2'>
                    <OptionSelect
                        aria-label={t('share.linkRole')}
                        options={roleOptions}
                        value={linkRole}
                        onValueChange={setLinkRole}
                        className='w-32 max-sm:flex-1'
                    />
                    <BusyButton
                        variant='outline'
                        size='default'
                        isBusy={busyKey === 'link'}
                        onClick={() => void handleInvite('link', { role: linkRole })}>
                        <Link2 aria-hidden='true' />
                        {t('share.linkMake')}
                    </BusyButton>
                </div>
            </div>
            {address === null ? null : (
                <div className={`${ROW_CLASS} flex items-stretch gap-2 bg-muted/30`}>
                    <Input
                        readOnly
                        aria-label={t('share.address')}
                        value={address}
                        onFocus={(event) => event.target.select()}
                        className='min-w-0 flex-1 font-mono'
                    />
                    <Button type='button' variant='outline' onClick={() => void copyAddress(address, t('publishCopied'))}>
                        <Copy aria-hidden='true' />
                        {t('publishCopy')}
                    </Button>
                </div>
            )}
        </>
    )

    const renderRequest = ({ id: requestId, person, email: personEmail, role: wanted, message }: MemoAccessRequest) => (
        <UserRow
            key={requestId}
            name={person.name}
            avatarUrl={person.image}
            description={[personEmail, t('share.wants', { role: getRoleName(wanted) }), message].filter(Boolean).join(' · ')}
            trailing={
                <>
                    <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        disabled={busyKey !== null}
                        onClick={() => void run(requestId, () => answerRequest(page.id, requestId, null))}>
                        {t('share.refuse')}
                    </Button>
                    <BusyButton
                        isBusy={busyKey === requestId}
                        onClick={() => {
                            const granted = roleOptions.find(({ value }) => value === wanted)?.value ?? LINK_ROLE
                            void run(requestId, () => answerRequest(page.id, requestId, granted))
                        }}>
                        {t('share.allow')}
                    </BusyButton>
                </>
            }
        />
    )

    const describeMember = ({ email: memberEmail, isInherited, pageTitle }: MemoMember) => {
        const place = isInherited ? t('share.from', { name: pageTitle || t('share.above') }) : null
        return [memberEmail, place].filter(Boolean).join(' · ') || undefined
    }

    const renderMemberEnd = (member: MemoMember) => {
        const { id: userId, name, role: given, isInherited } = member
        if (userId === me)
            return (
                <>
                    <span>{getRoleName(given)}</span>
                    {isInherited ? null : (
                        <BusyButton variant='outline' isBusy={busyKey === 'leave'} onClick={() => void handleLeave()}>
                            {t('share.leave')}
                        </BusyButton>
                    )}
                </>
            )
        if (!canManage) return getRoleName(given)
        if (given === 'none')
            return (
                <>
                    <span>{getRoleName(given)}</span>
                    <BusyButton variant='outline' isBusy={busyKey === userId} onClick={() => void run(userId, () => removeMember(page.id, userId))}>
                        {t('share.letIn')}
                    </BusyButton>
                </>
            )
        return (
            <>
                <OptionSelect
                    aria-label={t('share.roleOf', { name })}
                    options={roleOptions.map((option) => ({ ...option, isDisabled: isInherited && !isWiderOrSame(option.value, given) }))}
                    value={roleOptions.find(({ value }) => value === given)?.value ?? ''}
                    placeholder={getRoleName(given)}
                    disabled={busyKey !== null}
                    onValueChange={(next) => void run(userId, () => changeRole(page.id, userId, next))}
                    className='w-28'
                />
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('share.remove', { name })}
                    disabled={busyKey !== null}
                    onClick={() => void run(userId, () => (isInherited ? changeRole(page.id, userId, 'none') : removeMember(page.id, userId)))}>
                    <X aria-hidden='true' />
                </Button>
            </>
        )
    }

    const renderInvite = ({ id: inviteId, email: invited, role: given, expiresAt }: MemoInvite) => (
        <li key={inviteId} className='flex min-h-11 items-center gap-2 border-b border-border ps-3.5 pe-2'>
            <span className='flex min-w-0 flex-1 flex-col py-1.5'>
                <span className='truncate text-xs leading-4 font-medium'>{invited ?? t('share.linkInvite')}</span>
                <span className='truncate text-2xs leading-4 text-muted-foreground'>
                    {[getRoleName(given), expiresAt === null ? null : t('share.until', { date: formatLocalDate(expiresAt) })]
                        .filter(Boolean)
                        .join(' · ')}
                </span>
            </span>
            <BusyButton
                variant='ghost'
                isBusy={busyKey === inviteId}
                aria-label={t('share.takeBackOf', { name: invited ?? t('share.linkInvite') })}
                onClick={() => void run(inviteId, () => removeInvite(page.id, inviteId))}>
                {t('share.takeBack')}
            </BusyButton>
        </li>
    )

    const renderPeople = ({ owner, members, invites, requests, inherits }: MemoAccess) => (
        <ScrollFrame contentClassName='flex flex-col'>
            {canManage ? renderInviting() : null}
            {requests.length > 0 ? (
                <section aria-label={t('share.requests')}>
                    <SectionBar title={t('share.requests')} headingTag='h3' count={requests.length} />
                    <ul>{requests.map(renderRequest)}</ul>
                </section>
            ) : null}
            <section aria-label={t('share.people')}>
                <SectionBar title={t('share.people')} headingTag='h3' count={members.filter(({ role: given }) => given !== 'none').length + 1} />
                <ul>
                    <UserRow
                        name={owner.name}
                        avatarUrl={owner.image}
                        description={owner.id === me ? t('share.me') : undefined}
                        trailing={getRoleName('owner')}
                    />
                    {members.map((member) => (
                        <UserRow
                            key={member.id}
                            name={member.name}
                            avatarUrl={member.image}
                            description={member.id === me ? `${t('share.me')} · ${describeRole(member.role)}` : describeMember(member)}
                            trailing={renderMemberEnd(member)}
                        />
                    ))}
                </ul>
            </section>
            {invites.length > 0 ? (
                <section aria-label={t('share.invites')}>
                    <SectionBar title={t('share.invites')} headingTag='h3' count={invites.length} />
                    <ul>{invites.map(renderInvite)}</ul>
                </section>
            ) : null}
            {canManage && page.parentId !== null ? (
                <SwitchField
                    id={`${id}-inherits`}
                    label={t('share.inherits')}
                    description={t('share.inheritsHint')}
                    checked={inherits}
                    disabled={busyKey !== null}
                    onCheckedChange={(next) => void run('inherits', () => setInheritance(page.id, next))}
                    fieldClassName={ROW_CLASS}
                />
            ) : null}
        </ScrollFrame>
    )

    if (data !== undefined) return renderPeople(data)
    if (isError)
        return (
            <LoadError
                title={t('share.loadFailed')}
                description={t('publishLoadFailedDescription')}
                retryLabel={t('retry')}
                onRetry={() => void refetch()}
            />
        )
    return <ListSkeleton label={t('share.people')} variant='double' count={SKELETON_COUNT} />
}

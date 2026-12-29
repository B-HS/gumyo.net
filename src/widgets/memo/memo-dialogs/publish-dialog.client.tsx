'use client'

import { useQuery } from '@tanstack/react-query'
import { ChevronDown, Copy } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { FieldDescription, FieldError, FieldLabel } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isFolder, isListed, isWithinFolder } from '@entities/memo/page/page-tree'
import { createExpiry, getLastDay, isSlug, NEW_PUBLICATION, SLUG_MAX_LENGTH, toSlug } from '@entities/memo/publication/publication'
import { publicationsQueryOptions } from '@entities/memo/publication/publication.query'
import { PUBLIC_THEMES, type PublicationSettings, publicationSettingsSchema } from '@entities/memo/publication/publication.schema'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { usePublicationCommands } from '@features/memo/publication-commands/use-publication-commands'
import { useToday } from '@shared/hooks/use-today'
import { copyText } from '@shared/lib/copy-text'
import { formatLocalDateTime } from '@shared/lib/date'
import { toDateOnly } from '@shared/lib/date-only'
import { createPublicHref, PUBLIC_PATH } from '@shared/memo/lib/public-address'
import { BusyButton } from '@shared/ui/busy-button'
import { DateInput } from '@shared/ui/date-input'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SwitchField } from '@shared/ui/switch-field'

type PublishDialogProps = { page: MemoPage; onOpenChange: (isOpen: boolean) => void }

const ROW_CLASS = 'border-b border-border px-4 py-3'
const SKELETON_COUNT = 4

/** Publishes a memo, and changes how it is published. Once it is, a change is there at once. */
export const PublishDialog: FC<PublishDialogProps> = ({ page, onOpenChange }) => {
    const id = useId()
    const [slug, setSlug] = useState<string | null>(null)
    const [draft, setDraft] = useState<PublicationSettings>(NEW_PUBLICATION)
    const [isMoreOpen, setIsMoreOpen] = useState(false)
    const [busy, setBusy] = useState<'save' | 'publish' | 'stop' | null>(null)

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { save, stop } = usePublicationCommands()
    const getName = usePageName()
    const today = useToday()
    const { data, isError, refetch } = useQuery(publicationsQueryOptions())

    const publication = data?.find(({ pageId }) => pageId === page.id) ?? null
    const settings = publication ?? draft
    const address = slug ?? settings.slug
    const isAddressChanged = publication !== null && address !== publication.slug
    const isAddressWrong = address !== '' ? !isSlug(address) : publication !== null
    const isForEverybody = settings.audience === 'anyone'
    const childCount = [...pages.values()].filter((other) => other.kind === 'page' && isListed(other) && isWithinFolder(pages, other, page.id)).length

    const messages = { success: t('publishCopied'), error: t('publishCopyFailed') }
    const createAddress = (name: string) => `${window.location.origin}${createPublicHref(name)}`

    const run = async (kind: 'save' | 'publish' | 'stop', task: () => Promise<void>) => {
        if (busy !== null) return
        setBusy(kind)
        await task()
        setBusy(null)
    }

    /** The hub takes all settings together, so those that are not shown here go back as they were. */
    const change = (changes: Partial<PublicationSettings>) => {
        if (publication === null) {
            setDraft({ ...draft, ...changes })
            return
        }
        void run('save', async () => {
            const saved = await save(page.id, { ...publicationSettingsSchema.parse(publication), ...changes })
            if (saved !== null && changes.slug !== undefined) setSlug(null)
        })
    }

    const handlePublish = () =>
        run('publish', async () => {
            const saved = await save(page.id, { ...draft, slug: address || undefined })
            if (saved === null) return
            setSlug(null)
            await copyText(createAddress(saved.slug), { ...messages, success: t('publishDone') })
        })

    const handleStop = () =>
        run('stop', async () => {
            if (publication === null || !(await stop(page.id))) return
            setDraft(publicationSettingsSchema.parse(publication))
            setSlug(null)
        })

    const renderAddressButton = () => {
        if (publication === null) return null
        if (isAddressChanged)
            return (
                <BusyButton isBusy={busy === 'save'} size='default' disabled={isAddressWrong} onClick={() => change({ slug: address })}>
                    {t('publishAddressChange')}
                </BusyButton>
            )
        return (
            <Button type='button' variant='outline' onClick={() => void copyText(createAddress(publication.slug), messages)}>
                <Copy aria-hidden='true' />
                {t('publishCopy')}
            </Button>
        )
    }

    const renderSettings = () => (
        <div className='flex min-h-0 flex-col overflow-y-auto'>
            <div className={cn(ROW_CLASS, 'flex flex-col gap-2 py-4')}>
                <FieldLabel htmlFor={`${id}-address`} className='leading-4'>
                    {t('publishAddress')}
                </FieldLabel>
                <div className='flex items-center gap-2'>
                    <div className='flex h-9 min-w-0 flex-1 items-center border border-input bg-card focus-within:border-ring focus-within:ring-1 focus-within:ring-ring'>
                        <span aria-hidden='true' className='shrink-0 ps-2.5 font-mono text-xs text-muted-foreground max-md:text-base'>
                            <span className='max-sm:hidden'>{window.location.host}</span>
                            {PUBLIC_PATH}/
                        </span>
                        <Input
                            id={`${id}-address`}
                            value={address}
                            maxLength={SLUG_MAX_LENGTH}
                            placeholder={t('publishAddressEmpty')}
                            autoCapitalize='none'
                            autoComplete='off'
                            spellCheck={false}
                            aria-invalid={isAddressWrong}
                            aria-describedby={`${id}-address-hint`}
                            onChange={(event) => setSlug(toSlug(event.target.value))}
                            onBlur={() => (address === '' ? setSlug(null) : undefined)}
                            className='h-full min-w-0 flex-1 border-0 bg-transparent ps-0 font-mono focus-visible:ring-0'
                        />
                    </div>
                    {renderAddressButton()}
                </div>
                {isAddressWrong ? (
                    <FieldError id={`${id}-address-hint`}>{t('publishSlugInvalid')}</FieldError>
                ) : (
                    <FieldDescription id={`${id}-address-hint`}>
                        {t(publication === null ? 'publishAddressHint' : 'publishAddressKeep')}
                    </FieldDescription>
                )}
            </div>
            {childCount > 0 || isFolder(page) ? (
                <SwitchField
                    id={`${id}-children`}
                    label={t('publishChildren')}
                    description={t('publishChildrenHint', { count: childCount })}
                    checked={settings.includesChildren}
                    onCheckedChange={(includesChildren) => change({ includesChildren })}
                    fieldClassName={ROW_CLASS}
                />
            ) : null}
            <SwitchField
                id={`${id}-index`}
                label={t('publishIndex')}
                description={t(isForEverybody ? 'publishIndexHint' : 'publishIndexClosed')}
                checked={isForEverybody && settings.isIndexed}
                disabled={!isForEverybody}
                onCheckedChange={(isIndexed) => change({ isIndexed })}
                fieldClassName={ROW_CLASS}
            />
            <div className={cn(ROW_CLASS, 'flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-2')}>
                <div className='flex min-w-0 flex-col gap-1'>
                    <FieldLabel htmlFor={`${id}-expiry`} className='leading-4'>
                        {t('publishExpiry')}
                    </FieldLabel>
                    <FieldDescription>{t('publishExpiryHint')}</FieldDescription>
                </div>
                <DateInput
                    id={`${id}-expiry`}
                    ariaLabel={t('publishExpiry')}
                    value={getLastDay(settings)}
                    placeholder={t('publishExpiryNone')}
                    clearLabel={t('publishExpiryClear')}
                    isDateDisabled={(date) => today !== null && toDateOnly(date) < today}
                    onChange={(day) => change({ expiresAt: createExpiry(day) })}
                    onClear={() => change({ expiresAt: null })}
                    className='sm:w-48'
                />
            </div>
            <Button
                type='button'
                variant='ghost'
                aria-expanded={isMoreOpen}
                aria-controls={`${id}-more`}
                onClick={() => setIsMoreOpen(!isMoreOpen)}
                className={cn('h-9 shrink-0 justify-between px-4 text-xs', isMoreOpen && 'border-b border-border')}>
                {t('publishMore')}
                <ChevronDown aria-hidden='true' className={cn('transition-transform', isMoreOpen && 'rotate-180')} />
            </Button>
            <div id={`${id}-more`} hidden={!isMoreOpen} className='*:last:border-b-0'>
                <SwitchField
                    id={`${id}-audience`}
                    label={t('publishSignedIn')}
                    description={t('publishSignedInHint')}
                    checked={!isForEverybody}
                    onCheckedChange={(isClosed) => change({ audience: isClosed ? 'signed_in' : 'anyone' })}
                    fieldClassName={ROW_CLASS}
                />
                <SwitchField
                    id={`${id}-duplicate`}
                    label={t('publishDuplicate')}
                    description={t('publishDuplicateHint')}
                    checked={settings.allowsDuplicate}
                    onCheckedChange={(allowsDuplicate) => change({ allowsDuplicate })}
                    fieldClassName={ROW_CLASS}
                />
                <SwitchField
                    id={`${id}-path`}
                    label={t('publishPath')}
                    description={t('publishPathHint')}
                    checked={settings.showsPath}
                    onCheckedChange={(showsPath) => change({ showsPath })}
                    fieldClassName={ROW_CLASS}
                />
                <div className={cn(ROW_CLASS, 'flex flex-col gap-2')}>
                    <span id={`${id}-theme`} className='text-xs leading-4 font-medium'>
                        {t('publishTheme')}
                    </span>
                    <SegmentedControl
                        aria-labelledby={`${id}-theme`}
                        options={PUBLIC_THEMES.map((theme) => ({ value: theme, label: t(`publicTheme.${theme}`) }))}
                        value={settings.theme}
                        onChange={(theme) => change({ theme })}
                        isFullWidth
                    />
                </div>
            </div>
        </div>
    )

    const renderContent = () => {
        if (data !== undefined) return renderSettings()
        if (isError)
            return (
                <LoadError
                    title={t('publishLoadFailed')}
                    description={t('publishLoadFailedDescription')}
                    retryLabel={t('retry')}
                    onRetry={() => void refetch()}
                />
            )
        return <ListSkeleton label={t('publish')} variant='double' count={SKELETON_COUNT} />
    }

    const renderFooter = () => {
        if (data === undefined) return null
        if (publication === null)
            return (
                <DialogFooter>
                    <BusyButton isBusy={busy === 'publish'} disabled={isAddressWrong} onClick={() => void handlePublish()}>
                        {t('publishSubmit')}
                    </BusyButton>
                </DialogFooter>
            )
        return (
            <DialogFooter className='flex-row items-center'>
                <p className='flex min-w-0 flex-1 flex-wrap items-center gap-x-1 text-2xs leading-4 text-muted-foreground'>
                    {t('published')}
                    <time dateTime={publication.createdAt} className='font-mono tabular-nums'>
                        {formatLocalDateTime(publication.createdAt)}
                    </time>
                </p>
                <BusyButton variant='destructive' isBusy={busy === 'stop'} onClick={() => void handleStop()}>
                    {t('publishStop')}
                </BusyButton>
                <Button asChild size='sm'>
                    <a href={createPublicHref(publication.slug)} target='_blank' rel='noopener'>
                        {t('publishOpen')}
                    </a>
                </Button>
            </DialogFooter>
        )
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='publish-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('publish')}</DialogTitle>
                    <DialogDescription>{getName(page)}</DialogDescription>
                </DialogHeader>
                {renderContent()}
                {renderFooter()}
            </DialogContent>
        </Dialog>
    )
}

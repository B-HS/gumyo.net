'use client'

import { useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { Link } from '@/i18n/navigation'
import { clientFetch } from '@/shared/lib/fetch'
import { DEVELOPERS_PATH } from '@/shared/constant/route'
import { CellButton } from '@/shared/ui/cell-button'
import { PageBar } from '@/shared/ui/page-bar'
import { Button } from '@sharpening/core/components/button'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { Input } from '@sharpening/core/components/input'
import type { ApiTokenScope } from '@/shared/constant/developer-api'

type Token = {
    id: string
    tokenPrefix: string
    tokenLast4: string
    label: string
    scopes: ApiTokenScope[]
    expiresAt: string | null
    revokedAt: string | null
}
type Props = { initialTokens: Token[] }

export const DeveloperApiSettings: FC<Props> = ({ initialTokens }) => {
    const t = useTranslations('developerApi')
    const [tokens, setTokens] = useState(initialTokens)
    const [label, setLabel] = useState('')
    const [read, setRead] = useState(true)
    const [write, setWrite] = useState(false)
    const [inspect, setInspect] = useState(false)
    const [expiresAt, setExpiresAt] = useState('')
    const [issued, setIssued] = useState<string | null>(null)
    const [pending, setPending] = useState(false)
    const [error, setError] = useState(false)

    const refresh = async () => {
        const result = await clientFetch<{ items: Token[] }>('/api/developer-tokens')
        setTokens(result.items)
    }

    const create = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setPending(true)
        setError(false)
        try {
            const scopes = [read ? 'trips:read' : null, write ? 'trips:write' : null, inspect ? 'token:inspect' : null].filter(Boolean)
            const result = await clientFetch<Token & { token: string }>('/api/developer-tokens', {
                method: 'POST',
                body: JSON.stringify({ label, scopes, expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59.000Z`).toISOString() : null }),
            })
            setIssued(result.token)
            setLabel('')
            await refresh()
        } catch {
            setError(true)
        } finally {
            setPending(false)
        }
    }

    const revoke = async (id: string) => {
        if (!window.confirm(t('revokeConfirm'))) return
        try {
            await clientFetch(`/api/developer-tokens/${id}`, { method: 'DELETE' })
            await refresh()
        } catch {
            setError(true)
        }
    }

    return (
        <div className='flex flex-1 flex-col gap-px bg-seam'>
            <PageBar title={t('title')} description={t('description')}>
                <CellButton asChild>
                    <Link href={DEVELOPERS_PATH}>{t('viewDocs')}</Link>
                </CellButton>
            </PageBar>
            <form className='flex flex-col gap-4 bg-card px-3 py-4' onSubmit={create}>
                <label className='flex flex-col gap-1 text-xs font-medium' htmlFor='api-token-label'>
                    {t('label')}
                    <Input
                        id='api-token-label'
                        required
                        className='max-w-sm'
                        maxLength={80}
                        value={label}
                        placeholder={t('labelPlaceholder')}
                        onChange={(event) => setLabel(event.target.value)}
                    />
                </label>
                <fieldset className='flex flex-col gap-2 text-xs'>
                    <legend className='font-medium'>{t('scopes')}</legend>
                    <label className='flex w-fit items-center gap-2'>
                        <Checkbox checked={read} onCheckedChange={(checked) => setRead(checked === true)} />
                        {t('read')}
                    </label>
                    <label className='flex w-fit items-center gap-2'>
                        <Checkbox checked={write} onCheckedChange={(checked) => setWrite(checked === true)} />
                        {t('write')}
                    </label>
                    <label className='flex w-fit items-center gap-2'>
                        <Checkbox checked={inspect} onCheckedChange={(checked) => setInspect(checked === true)} />
                        {t('inspect')}
                    </label>
                </fieldset>
                <label className='flex flex-col gap-1 text-xs font-medium' htmlFor='api-token-expiry'>
                    {t('expires')}
                    <Input
                        id='api-token-expiry'
                        className='max-w-sm'
                        type='date'
                        value={expiresAt}
                        onChange={(event) => setExpiresAt(event.target.value)}
                    />
                </label>
                <Button className='w-fit' type='submit' disabled={pending || (!read && !write && !inspect)}>
                    {t('create')}
                </Button>
                {error ? (
                    <p role='alert' className='text-xs text-destructive'>
                        {t('error')}
                    </p>
                ) : null}
            </form>
            {issued ? (
                <section className='flex flex-col gap-2 bg-card p-3'>
                    <strong className='text-sm'>{t('created')}</strong>
                    <p className='text-xs'>{t('copyWarning')}</p>
                    <code className='text-xs break-all'>{issued}</code>
                    <Button
                        className='w-fit'
                        type='button'
                        variant='outline'
                        onClick={() => void navigator.clipboard.writeText(issued).then(() => setIssued(null))}>
                        {t('copy')}
                    </Button>
                </section>
            ) : null}
            <section className='flex flex-col gap-px bg-seam'>
                {tokens.length === 0 ? (
                    <p className='bg-card p-3 text-xs text-muted-foreground'>{t('empty')}</p>
                ) : (
                    tokens.map((token) => (
                        <div key={token.id} className='flex flex-wrap items-center gap-3 bg-card p-3 text-xs'>
                            <div className='min-w-48 flex-1'>
                                <p className='font-medium'>{token.label}</p>
                                <code>
                                    {token.tokenPrefix}…{token.tokenLast4}
                                </code>
                            </div>
                            <span>{token.revokedAt ? t('revoked') : t('active')}</span>
                            {!token.revokedAt ? (
                                <Button type='button' variant='destructive' size='sm' onClick={() => void revoke(token.id)}>
                                    {t('revoke')}
                                </Button>
                            ) : null}
                        </div>
                    ))
                )}
            </section>
            <div aria-hidden className='min-h-0 flex-1 bg-background' />
        </div>
    )
}

'use client'

import { ChevronDown } from 'lucide-react'
import { type FC, useId } from 'react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@sharpening/core/components/collapsible'
import type { InvalidSiteLink } from '@entities/site-settings/site-link.schema'
import { BarButton } from '@shared/ui/bar-button'
import { CountText } from '@shared/ui/count-text'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SITE_LINK_SECTION_LABEL } from '@widgets/gumyo/site-settings/site-settings-label.constant'

export type InvalidLinkListProps = {
    links: readonly InvalidSiteLink[]
    linkDetailPath: string
    open: boolean
    /** Whether the form holds unsaved changes, which fixing or deleting a link would drop. */
    isLocked: boolean
    canDelete: boolean
    onOpenChange: (open: boolean) => void
    onDelete: (link: InvalidSiteLink) => void
}

const TITLE = '규칙에 어긋난 링크'
const SECTION_LABELS = new Map<string, string>(Object.entries(SITE_LINK_SECTION_LABEL))

const describeReason = ({ reason, section, icon }: InvalidSiteLink) => {
    if (reason === 'section') return `없는 구역: ${section}`
    if (reason === 'href') return '쓸 수 없는 주소'
    return reason === 'icon' ? `없는 아이콘: ${icon}` : '규칙에 맞지 않음'
}

const describeLink = (link: InvalidSiteLink) => [describeReason(link), SECTION_LABELS.get(link.section), link.href].filter(Boolean).join(' · ')

/** Links that the blog leaves out because they break the rules. The address is shown as text only, since it may hold any scheme. */
export const InvalidLinkList: FC<InvalidLinkListProps> = ({ links, linkDetailPath, open, isLocked, canDelete, onOpenChange, onDelete }) => {
    const titleId = useId()
    const lockId = useId()

    const lockedDescription = isLocked ? lockId : undefined

    return (
        <Collapsible asChild open={open} onOpenChange={onOpenChange}>
            <section data-slot='invalid-link-list' aria-labelledby={titleId} className='flex shrink-0 flex-col border-b border-border bg-card'>
                <h2 className='flex h-9'>
                    <CollapsibleTrigger className='flex min-w-0 flex-1 items-center gap-2.5 px-3.5 text-start hover:bg-muted/45 focus-visible:-outline-offset-1'>
                        <span id={titleId} className='truncate text-xs leading-normal font-semibold text-destructive'>
                            {TITLE}
                        </span>
                        <CountText value={links.length} unit='개' />
                        <ChevronDown aria-hidden='true' className='ms-auto size-3.5 shrink-0 text-muted-foreground' />
                    </CollapsibleTrigger>
                </h2>
                <CollapsibleContent>
                    <p id={lockId} className='border-t border-border px-3.5 py-2 text-2xs leading-normal text-muted-foreground'>
                        {isLocked
                            ? '저장하지 않은 변경이 있어 고치거나 삭제할 수 없습니다. 먼저 저장하거나 되돌리세요.'
                            : '블로그에 나오지 않는 링크입니다. 아래의 프로필과 링크를 저장해도 지워지지 않습니다.'}
                    </p>
                    <RowList labelledBy={titleId} hasClosingLine={false} className='border-t border-border'>
                        {links.map((link) => {
                            const name = link.label || link.slug

                            return (
                                <ListRow
                                    key={link.id}
                                    isWrapped
                                    title={name}
                                    description={describeLink(link)}
                                    action={
                                        <>
                                            <BarButton
                                                label='고치기'
                                                aria-label={`${name} 고치기`}
                                                aria-describedby={lockedDescription}
                                                href={`${linkDetailPath}/${link.id}`}
                                                disabled={isLocked}
                                                className='min-w-14 sm:min-w-20'
                                            />
                                            {canDelete ? (
                                                <BarButton
                                                    label='삭제'
                                                    aria-label={`${name} 삭제`}
                                                    aria-describedby={lockedDescription}
                                                    disabled={isLocked}
                                                    onClick={() => onDelete(link)}
                                                    className='min-w-14 sm:min-w-20'
                                                />
                                            ) : null}
                                        </>
                                    }
                                />
                            )
                        })}
                    </RowList>
                </CollapsibleContent>
            </section>
        </Collapsible>
    )
}

'use client'

import Image from 'next/image'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { localizedFrom, withLangValue } from '@entities/web-resume/localized-text'
import type { LocalizedText, WebResumeProfile } from '@entities/web-resume/web-resume.type'
import { EditIconButton } from '@features/web-resume/edit-icon-button'
import { EditableText } from '@features/web-resume/editable-text'
import { ResumeHeaderList } from '@features/web-resume/header-list'

const TEXT_ITEM_FIELDS = ['jobTitle', 'location', 'birthday'] as const
const LINK_ITEM_FIELDS = ['github', 'blog'] as const
const NAME_FIELDS = [
    { name: 'lastName', reading: 'lastNameReading' },
    { name: 'firstName', reading: 'firstNameReading' },
] as const

export type IntroduceLabels = Record<Exclude<keyof WebResumeProfile, 'introduce'>, string> & { line: string; addLine: string; removeLine: string }

export type IntroduceProps = {
    profile: WebResumeProfile
    lang: keyof LocalizedText
    labels: IntroduceLabels
    picture?: { src: string; width: number; height: number }
    edit?: { onProfileChange: (profile: WebResumeProfile) => void }
}

/**
 * Name, contacts and introduction lines at the top of the resume. The `picture` stands on the right of them. `line` and `removeLine` are templates that get the position as `{index}`.
 */
export const Introduce: FC<IntroduceProps> = ({ profile, lang, labels, picture, edit }) => {
    const changeProfile = (partial: Partial<WebResumeProfile>) => edit?.onProfileChange({ ...profile, ...partial })

    const changeTextItem = (index: number, value: string) => {
        const field = TEXT_ITEM_FIELDS[index]
        changeProfile({ [field]: withLangValue(profile[field], lang, value) })
    }

    const changeLine = (index: number, value: string) =>
        changeProfile({ introduce: profile.introduce.with(index, withLangValue(profile.introduce[index], lang, value)) })

    const introduction = (
        <div data-slot='introduce' className={cn('flex flex-col gap-1.5 p-1.5 pt-3', picture && 'min-w-0 flex-1')}>
            <div className='flex flex-wrap items-baseline gap-1.25 leading-tight'>
                <h1 className='text-xl font-extrabold'>
                    {NAME_FIELDS.map(({ name, reading }, index) => (
                        <span key={name}>
                            {index > 0 ? <>&nbsp;</> : null}
                            <ruby>
                                {edit ? (
                                    <EditableText value={profile[name]} label={labels[name]} onCommit={(value) => changeProfile({ [name]: value })} />
                                ) : (
                                    profile[name]
                                )}
                                <rt className='font-medium text-muted-foreground'>
                                    {edit ? (
                                        <EditableText
                                            value={profile[reading][lang]}
                                            label={labels[reading]}
                                            onCommit={(value) => changeProfile({ [reading]: withLangValue(profile[reading], lang, value) })}
                                        />
                                    ) : (
                                        profile[reading][lang]
                                    )}
                                </rt>
                            </ruby>
                        </span>
                    ))}
                </h1>
                <ResumeHeaderList
                    type='text'
                    items={TEXT_ITEM_FIELDS.map((field) => profile[field][lang])}
                    labels={TEXT_ITEM_FIELDS.map((field) => labels[field])}
                    edit={edit && { onItemCommit: changeTextItem }}
                />
            </div>
            <div className='flex flex-wrap items-center gap-1.25 py-px'>
                <ResumeHeaderList
                    type='mail'
                    items={[profile.email]}
                    labels={[labels.email]}
                    isFullWidth
                    edit={edit && { onItemCommit: (_, email) => changeProfile({ email }) }}
                />
                <ResumeHeaderList
                    type='link'
                    items={LINK_ITEM_FIELDS.map((field) => profile[field])}
                    labels={LINK_ITEM_FIELDS.map((field) => labels[field])}
                    edit={edit && { onItemCommit: (index, value) => changeProfile({ [LINK_ITEM_FIELDS[index]]: value }) }}
                />
            </div>
            <ul className='flex flex-wrap gap-x-3 gap-y-0.5 text-sm font-medium'>
                {profile.introduce.map((line, index) => (
                    <li key={index} className='inline-flex items-center gap-1'>
                        {'• '}
                        {edit ? (
                            <>
                                <EditableText
                                    value={line[lang]}
                                    label={formatLabel(labels.line, { index: index + 1 })}
                                    onCommit={(value) => changeLine(index, value)}
                                />
                                <EditIconButton
                                    action='remove'
                                    label={formatLabel(labels.removeLine, { index: index + 1 })}
                                    onClick={() => changeProfile({ introduce: profile.introduce.toSpliced(index, 1) })}
                                />
                            </>
                        ) : (
                            line[lang]
                        )}
                    </li>
                ))}
                {edit ? (
                    <li>
                        <EditIconButton
                            action='add'
                            label={labels.addLine}
                            onClick={() => changeProfile({ introduce: [...profile.introduce, localizedFrom('')] })}
                        />
                    </li>
                ) : null}
            </ul>
        </div>
    )

    if (!picture) return introduction

    return (
        <div className='flex items-start gap-2'>
            {introduction}
            <Image
                {...picture}
                alt={`${profile.lastName} ${profile.firstName}`}
                unoptimized
                loading='eager'
                className='mt-3 mr-1.5 h-32 w-auto shrink-0 not-print:max-md:h-24'
            />
        </div>
    )
}

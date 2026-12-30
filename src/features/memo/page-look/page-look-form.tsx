'use client'

import { ImageUp } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useRef } from 'react'
import { Button } from '@sharpening/core/components/button'
import { OPTION_COLORS } from '@entities/memo/database/database.schema'
import { type MemoPage, PAGE_FONTS, PAGE_PAPERS } from '@entities/memo/page/page.schema'
import { ColorRow } from '@features/memo/body-style/color-row'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useMemoSettings } from '@features/memo/memo-store/use-memo-settings'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { useCoverFile } from '@features/memo/page-look/use-cover-file'
import { WHOLE_ZOOM } from '@features/memo/page-look/text-scale'
import { PAGE_THEMES, usePageView, ZOOM } from '@features/memo/page-look/use-page-view'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { FormField } from '@shared/ui/form-field'
import { LabeledSlider } from '@shared/ui/labeled-slider'
import { OptionSelect } from '@shared/ui/option-select'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SwitchField } from '@shared/ui/switch-field'

type PageLookFormProps = {
    page: MemoPage
    /** Whoever can only read a memo still chooses how it is shown on the own device. */
    isEditable: boolean
    onIconPress: () => void
}

const PERCENT = 100

/** How a memo looks. Everything shows at once. */
export const PageLookForm: FC<PageLookFormProps> = ({ page, isEditable, onIconPress }) => {
    const inputRef = useRef<HTMLInputElement>(null)

    const id = useId()
    const t = useTranslations('memo')
    const { settings } = useMemoState()
    const { changeSettings } = useMemoSettings()
    const { changeStyle, changeCover } = useMemoCommands()
    const { view, changeView } = usePageView(page.id)
    const putCover = useCoverFile()

    const { cover, icon, style } = page
    const coverColor = cover?.type === 'color' ? (OPTION_COLORS.find((name) => name === cover.color) ?? null) : null

    const renderShared = () => (
        <div className='flex flex-col gap-4 border-b border-border p-4'>
            <div className='flex items-center justify-between gap-3'>
                <p className='text-xs leading-4 font-medium'>{t('icon.title')}</p>
                <Button type='button' variant='outline' size='sm' onClick={onIconPress}>
                    <PageIcon icon={icon} />
                    {t('icon.choose')}
                </Button>
            </div>
            <div className='flex flex-col gap-2.5'>
                <ColorRow
                    label={t('look.cover')}
                    noneLabel={t('look.coverNone')}
                    value={coverColor}
                    onChange={(color) => changeCover(page, color === null ? null : { type: 'color', color })}
                />
                <div className='flex gap-1.5'>
                    <Button type='button' variant='outline' size='sm' onClick={() => inputRef.current?.click()}>
                        <ImageUp aria-hidden='true' />
                        {t('look.coverPicture')}
                    </Button>
                    {cover === null ? null : (
                        <Button type='button' variant='ghost' size='sm' onClick={() => changeCover(page, null)}>
                            {t('look.coverRemove')}
                        </Button>
                    )}
                </div>
                <FilePickerInput ref={inputRef} accept='image/*' onSelect={(files) => void putCover(page, files)} />
                {cover?.type === 'file' ? (
                    <LabeledSlider
                        key={cover.fileId}
                        label={t('look.coverPlace')}
                        value={Math.round(cover.offset * PERCENT)}
                        display={`${Math.round(cover.offset * PERCENT)}%`}
                        min={0}
                        max={PERCENT}
                        step={5}
                        hasRangeFill={false}
                        onChange={(offset) => changeCover(page, { ...cover, offset: offset / PERCENT })}
                    />
                ) : null}
            </div>
            <FormField label={t('look.font')} htmlFor={`${id}-font`}>
                <SegmentedControl
                    aria-label={t('look.font')}
                    options={PAGE_FONTS.map((value) => ({ value, label: t(`look.fontOf.${value}`) }))}
                    value={style?.font ?? 'default'}
                    onChange={(font) => changeStyle(page, { font: font === 'default' ? undefined : font })}
                    isFullWidth
                />
            </FormField>
            <FormField label={t('look.paper')} htmlFor={`${id}-paper`}>
                <OptionSelect
                    id={`${id}-paper`}
                    options={PAGE_PAPERS.map((value) => ({ value, label: t(`look.paperOf.${value}`) }))}
                    value={style?.paper ?? 'none'}
                    onValueChange={(paper) => changeStyle(page, { paper: paper === 'none' ? undefined : paper })}
                />
            </FormField>
            <SwitchField
                id={`${id}-small`}
                label={t('look.small')}
                checked={style?.isSmall === true}
                onCheckedChange={(isSmall) => changeStyle(page, { isSmall: isSmall || undefined })}
            />
            <SwitchField
                id={`${id}-wide`}
                label={t('look.wide')}
                checked={style?.isWide === true}
                onCheckedChange={(isWide) => changeStyle(page, { isWide: isWide || undefined })}
            />
        </div>
    )

    return (
        <div data-slot='page-look' className='flex flex-col'>
            {isEditable ? renderShared() : null}
            <div className='flex flex-col gap-4 p-4'>
                <SwitchField
                    id={`${id}-contents`}
                    label={t('look.contents')}
                    description={t('look.contentsHint')}
                    checked={settings.client.showsContents === true}
                    onCheckedChange={(showsContents) => changeSettings({ client: { showsContents } })}
                />
                <p className='text-2xs leading-4 text-muted-foreground'>{t('look.here')}</p>
                <LabeledSlider
                    label={t('look.zoom')}
                    value={view.zoom}
                    display={`${view.zoom}%`}
                    min={ZOOM.min}
                    max={ZOOM.max}
                    step={ZOOM.step}
                    hasRangeFill={false}
                    onChange={(zoom) => changeView({ zoom })}
                />
                {view.zoom === WHOLE_ZOOM ? null : (
                    <Button type='button' variant='outline' size='sm' className='self-start' onClick={() => changeView({ zoom: WHOLE_ZOOM })}>
                        {t('look.zoomReset')}
                    </Button>
                )}
                <FormField label={t('look.theme')} htmlFor={`${id}-theme`}>
                    <SegmentedControl
                        aria-label={t('look.theme')}
                        options={PAGE_THEMES.map((value) => ({ value, label: t(`look.themeOf.${value}`) }))}
                        value={view.theme}
                        onChange={(theme) => changeView({ theme })}
                        isFullWidth
                    />
                </FormField>
            </div>
        </div>
    )
}

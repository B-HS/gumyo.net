import type { FC } from 'react'
import { ChevronDownIcon } from 'lucide-react'
import { Button } from '@sharpening/core/components/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@sharpening/core/components/collapsible'
import { setKeySize } from '@entities/keyboard-studio/kle/edit'
import { isEncoderKey } from '@entities/keyboard-studio/kle/encoder'
import type { KleKey } from '@entities/keyboard-studio/kle/types'
import { NumberField } from '@features/keyboard-studio/number-field/number-field'

type KeyPositionFieldsProps = {
    kleKey: KleKey
    onUpdateSelected: (updater: (key: KleKey) => KleKey) => void
}

const POSITION_STEP = 0.25
const SIZE_MIN = 0.25

export const KeyPositionFields: FC<KeyPositionFieldsProps> = ({ kleKey, onUpdateSelected }) => {
    const update = (patch: Partial<KleKey>) => onUpdateSelected((key) => ({ ...key, ...patch }))

    return (
        <>
            <div className='grid grid-cols-2 gap-3'>
                <NumberField label='X' value={kleKey.x} step={POSITION_STEP} onCommit={(x) => update({ x })} />
                <NumberField label='Y' value={kleKey.y} step={POSITION_STEP} onCommit={(y) => update({ y })} />
                <NumberField
                    label='Width'
                    value={kleKey.width}
                    step={POSITION_STEP}
                    min={SIZE_MIN}
                    onCommit={(width) => onUpdateSelected((key) => setKeySize(key, { width }))}
                />
                <NumberField
                    label='Height'
                    value={kleKey.height}
                    step={POSITION_STEP}
                    min={SIZE_MIN}
                    disabled={isEncoderKey(kleKey)}
                    onCommit={(height) => onUpdateSelected((key) => setKeySize(key, { height }))}
                />
            </div>
            <Collapsible>
                <CollapsibleTrigger asChild>
                    <Button type='button' variant='ghost' size='xs' className='-ms-2 text-muted-foreground'>
                        <ChevronDownIcon aria-hidden='true' />
                        Advanced size
                    </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className='grid grid-cols-2 gap-3 pt-3'>
                    <NumberField label='X2' value={kleKey.x2} step={POSITION_STEP} onCommit={(x2) => update({ x2 })} />
                    <NumberField label='Y2' value={kleKey.y2} step={POSITION_STEP} onCommit={(y2) => update({ y2 })} />
                    <NumberField label='Width2' value={kleKey.width2} step={POSITION_STEP} min={SIZE_MIN} onCommit={(width2) => update({ width2 })} />
                    <NumberField
                        label='Height2'
                        value={kleKey.height2}
                        step={POSITION_STEP}
                        min={SIZE_MIN}
                        onCommit={(height2) => update({ height2 })}
                    />
                </CollapsibleContent>
            </Collapsible>
        </>
    )
}

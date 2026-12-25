'use client'

import type { FC } from 'react'
import { toast } from 'sonner'
import { Switch } from '@sharpening/core/components/switch'
import { useActivateSpotifyWidget } from '@entities/gumyo/spotify/spotify.query'
import type { OwnedSpotifyWidget } from '@entities/gumyo/spotify/spotify.schema'

type SpotifyWidgetSwitchProps = { widget: OwnedSpotifyWidget; widgetName: string }

const showTurnedOn = () => void toast.success('위젯을 켰습니다.')

/** Sends the wanted value, not a flip, and locks only its own row meanwhile. Turning off does not ask, because its toast offers to undo. */
export const SpotifyWidgetSwitch: FC<SpotifyWidgetSwitchProps> = ({ widget: { id, isActive }, widgetName }) => {
    const { mutate: restore, isPending: isRestoring } = useActivateSpotifyWidget({ onSuccess: showTurnedOn })
    const {
        mutate: activate,
        isPending: isActivating,
        variables,
    } = useActivateSpotifyWidget({
        onSuccess: (widget) => {
            if (widget.isActive) return showTurnedOn()
            toast.success('위젯을 껐습니다. 넣은 곳에 그림이 나오지 않습니다.', {
                action: { label: '되돌리기', onClick: () => restore({ id, isActive: true }) },
            })
        },
    })

    const isBusy = isActivating || isRestoring
    const wantedIsActive = isRestoring || (isActivating ? variables.isActive : isActive)

    const handleChange = (nextIsActive: boolean) => {
        if (!isBusy) activate({ id, isActive: nextIsActive })
    }

    return (
        <Switch
            aria-label={`${widgetName} 사용`}
            aria-busy={isBusy || undefined}
            aria-disabled={isBusy || undefined}
            checked={wantedIsActive}
            onCheckedChange={handleChange}
            className='align-middle aria-disabled:cursor-progress aria-disabled:opacity-40'
        />
    )
}

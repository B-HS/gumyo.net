import type { FC } from 'react'
import type { TripDetail } from '@entities/trip/trip/trip.type'
import type { EditorTab } from '@widgets/trip/trip-editor/trip-editor.constant'

export type TripEditorTabProps = {
    tripId: string
    detail: TripDetail
    isUploadEnabled: boolean
}

export type TripEditorTab = {
    id: EditorTab
    labelKey: `tabs.${EditorTab}`
    /** Drawn as a component under the `FormScope` of the editor, so it can use hooks and `useFormScope`. */
    render: FC<TripEditorTabProps>
}

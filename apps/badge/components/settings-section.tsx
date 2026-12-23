import type { FC, PropsWithChildren } from 'hono/jsx'

type SettingsSectionProps = PropsWithChildren<{ title: string }>

export const SettingsSection: FC<SettingsSectionProps> = ({ title, children }) => (
    <section class='border-b border-border last:border-b-0'>
        <h2 class='sp-panel-header text-xs font-semibold'>{title}</h2>
        <div class='grid grid-cols-2 gap-3 p-3'>{children}</div>
    </section>
)

import type { FC } from 'hono/jsx'
import { ColorField } from '@components/color-field'
import { Field } from '@components/field'
import { SettingsSection } from '@components/settings-section'

const FONT_WEIGHTS = [
    { value: 100, label: '100 (Thin)' },
    { value: 200, label: '200 (Extra Light)' },
    { value: 300, label: '300 (Light)' },
    { value: 400, label: '400 (Normal)' },
    { value: 500, label: '500 (Medium)' },
    { value: 600, label: '600 (Semi Bold)' },
    { value: 700, label: '700 (Bold)' },
    { value: 800, label: '800 (Extra Bold)' },
    { value: 900, label: '900 (Black)' },
] as const

const DEFAULT_FONT_WEIGHT = 400

export const SettingsForm: FC = () => (
    <div id='settings-form' class='bg-card max-lg:border-t max-lg:border-border lg:w-90 lg:shrink-0 lg:border-e lg:border-border'>
        <SettingsSection title='Content'>
            <Field label='Text' htmlFor='text' isWide>
                <input type='text' id='text' value='Badge' maxlength={1000} class='sp-input' />
            </Field>
            <Field label='Width' htmlFor='width'>
                <input type='number' id='width' value='800' min='1' max='4096' class='sp-input font-mono' />
            </Field>
            <Field label='Height' htmlFor='height'>
                <input type='number' id='height' value='250' min='1' max='4096' class='sp-input font-mono' />
            </Field>
        </SettingsSection>
        <SettingsSection title='Color'>
            <ColorField id='color' label='Text' defaultValue='#000000' />
            <ColorField id='backgroundColor' label='Background' defaultValue='#ffffff' />
        </SettingsSection>
        <SettingsSection title='Type'>
            <Field label='Font' htmlFor='font'>
                <select id='font' class='sp-select'>
                    <option value='Inter'>Inter</option>
                    <option value='Noto Sans KR'>Noto Sans KR</option>
                </select>
            </Field>
            <Field label='Weight' htmlFor='fontWeight'>
                <select id='fontWeight' class='sp-select'>
                    {FONT_WEIGHTS.map(({ value, label }) => (
                        <option value={value} selected={value === DEFAULT_FONT_WEIGHT}>
                            {label}
                        </option>
                    ))}
                </select>
            </Field>
            <Field label='Size' htmlFor='fontSize' hint='Empty = 50% of height'>
                <input type='number' id='fontSize' value='32' min='0' max='500' placeholder='Auto' class='sp-input font-mono' />
            </Field>
            <Field label='Google Fonts' htmlFor='googleFont' hint='Overrides the font'>
                <input type='text' id='googleFont' placeholder='Roboto' class='sp-input' />
            </Field>
        </SettingsSection>
        <SettingsSection title='Icon'>
            <Field label='Size' htmlFor='iconSize' hint='Empty = font size × 1.2'>
                <input type='number' id='iconSize' min='0' max='500' placeholder='Auto' class='sp-input font-mono' />
            </Field>
            <Field label='Custom URL' htmlFor='iconUrl' hint='Overrides the library'>
                <input type='text' id='iconUrl' placeholder='https://example.com/icon.svg' class='sp-input' />
            </Field>
        </SettingsSection>
        <SettingsSection title='Advanced'>
            <Field label='Tailwind classes' htmlFor='tailwind' isWide>
                <input type='text' id='tailwind' placeholder='rounded-lg shadow-md' class='sp-input font-mono' />
            </Field>
            <Field label='Custom CSS (JSON)' htmlFor='css' isWide>
                <textarea id='css' placeholder='{"borderRadius": "10px"}' rows={2} class='sp-textarea font-mono'></textarea>
            </Field>
            <ul id='validationErrors' class='sp-alert col-span-2 hidden' data-variant='destructive' role='alert'></ul>
        </SettingsSection>
    </div>
)

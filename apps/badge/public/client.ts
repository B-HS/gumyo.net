type ImageConfig = {
    width: number
    height: number
    text: string
    font: string
    fontSize: number
    fontWeight: number
    color: string
    backgroundColor: string
    icon: string
    iconUrl: string
    iconSize: number
    tailwind: string
    css: string
}

type ValidationError = {
    field: string
    message: string
}

const DEFAULT_CONFIG: ImageConfig = {
    width: 800,
    height: 250,
    text: 'Badge',
    font: 'Inter',
    fontSize: 32,
    fontWeight: 400,
    color: '#000000',
    backgroundColor: '#ffffff',
    icon: '',
    iconUrl: '',
    iconSize: 0,
    tailwind: '',
    css: '',
}

const COPY_LABEL = 'Copy'
const FEEDBACK_DURATION_MS = 1500

const debounce = <T extends (...args: Parameters<T>) => void>(fn: T, delay: number) => {
    let timeoutId: ReturnType<typeof setTimeout>
    return (...args: Parameters<T>) => {
        clearTimeout(timeoutId)
        timeoutId = setTimeout(() => fn(...args), delay)
    }
}

const validate = (config: ImageConfig): ValidationError[] => {
    const errors: ValidationError[] = []

    if (config.width < 1 || config.width > 4096 || !Number.isInteger(config.width)) {
        errors.push({ field: 'width', message: 'Width must be an integer between 1 and 4096' })
    }
    if (config.height < 1 || config.height > 4096 || !Number.isInteger(config.height)) {
        errors.push({ field: 'height', message: 'Height must be an integer between 1 and 4096' })
    }
    if (config.text.length > 1000) {
        errors.push({ field: 'text', message: 'Text must be 1000 characters or less' })
    }
    if (config.fontSize !== 0 && (config.fontSize < 8 || config.fontSize > 500)) {
        errors.push({ field: 'fontSize', message: 'Font size must be empty (auto) or between 8 and 500' })
    }

    if (config.css) {
        try {
            JSON.parse(config.css)
        } catch {
            errors.push({ field: 'css', message: 'Custom CSS must be valid JSON' })
        }
    }

    return errors
}

const buildQueryParams = (config: ImageConfig) => {
    const params = new URLSearchParams()
    params.set('width', String(config.width))
    params.set('height', String(config.height))
    params.set('text', config.text)
    params.set('font', config.font)
    if (config.fontSize > 0) params.set('fontSize', String(config.fontSize))
    params.set('fontWeight', String(config.fontWeight))
    params.set('color', config.color)
    params.set('backgroundColor', config.backgroundColor)
    if (config.icon) params.set('icon', config.icon)
    if (config.iconUrl) params.set('iconUrl', config.iconUrl)
    params.set('iconSize', String(config.iconSize))
    if (config.tailwind) params.set('tailwind', config.tailwind)
    if (config.css) params.set('css', config.css)
    return params
}

const buildPreviewUrl = (config: ImageConfig) => `/api/image?${buildQueryParams(config)}&_t=${Date.now()}`

const buildFullUrl = (config: ImageConfig) => `${window.location.origin}/api/image?${buildQueryParams(config)}`

const OUTPUT_BUILDERS: Record<string, (config: ImageConfig) => string> = {
    url: buildFullUrl,
    markdown: (config) => `![${config.text}](${buildFullUrl(config)})`,
    html: (config) => {
        const image = document.createElement('img')
        image.src = buildFullUrl(config)
        image.alt = config.text
        return image.outerHTML
    },
}

const setupColorPicker = (id: string, initialValue: string, onChange: (color: string) => void) => {
    const trigger = document.getElementById(`${id}-trigger`) as HTMLButtonElement
    const preview = document.getElementById(`${id}-preview`) as HTMLDivElement
    const valueDisplay = document.getElementById(`${id}-value`) as HTMLSpanElement
    const nativeInput = document.getElementById(`${id}-native`) as HTMLInputElement
    const popover = document.getElementById(`${id}-popover`) as HTMLDivElement
    const textInput = document.getElementById(`${id}-input`) as HTMLInputElement
    const eyedropper = document.getElementById(`${id}-eyedropper`) as HTMLButtonElement
    const swatches = document.querySelectorAll(`.${id}-swatch`) as NodeListOf<HTMLButtonElement>

    let currentColor = initialValue
    let isOpen = false

    const updateUI = (color: string) => {
        currentColor = color
        preview.style.backgroundColor = color
        valueDisplay.textContent = color
        textInput.value = color
        nativeInput.value = color
        onChange(color)
    }

    const openPopover = () => {
        popover.classList.remove('hidden')
        trigger.setAttribute('aria-expanded', 'true')
        isOpen = true
    }

    const closePopover = () => {
        popover.classList.add('hidden')
        trigger.setAttribute('aria-expanded', 'false')
        isOpen = false
    }

    trigger.onclick = (e) => {
        e.stopPropagation()
        if (isOpen) {
            closePopover()
        } else {
            openPopover()
        }
    }

    popover.onclick = (e) => e.stopPropagation()

    popover.onkeydown = (e) => {
        if (e.key !== 'Escape') return
        closePopover()
        trigger.focus()
    }

    swatches.forEach((swatch) => {
        swatch.onclick = () => {
            const color = swatch.dataset.color
            if (color) {
                updateUI(color)
            }
        }
    })

    textInput.oninput = () => {
        const value = textInput.value
        if (/^#[0-9A-Fa-f]{6}$/.test(value) || /^#[0-9A-Fa-f]{3}$/.test(value)) {
            updateUI(value)
        }
    }

    textInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
            closePopover()
        }
    }

    nativeInput.oninput = () => {
        updateUI(nativeInput.value)
    }

    if ('EyeDropper' in window) {
        eyedropper.onclick = async () => {
            try {
                const eyeDropper = new (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper()
                const result = await eyeDropper.open()
                updateUI(result.sRGBHex)
            } catch {
                nativeInput.click()
            }
        }
    } else {
        eyedropper.onclick = () => nativeInput.click()
    }

    return { close: closePopover, getValue: () => currentColor }
}

const init = () => {
    const widthInput = document.getElementById('width') as HTMLInputElement
    const heightInput = document.getElementById('height') as HTMLInputElement
    const textInput = document.getElementById('text') as HTMLInputElement
    const fontSizeInput = document.getElementById('fontSize') as HTMLInputElement
    const fontSelect = document.getElementById('font') as HTMLSelectElement
    const googleFontInput = document.getElementById('googleFont') as HTMLInputElement
    const fontWeightSelect = document.getElementById('fontWeight') as HTMLSelectElement
    const iconGroup = document.getElementById('icon') as HTMLDivElement
    const iconUrlInput = document.getElementById('iconUrl') as HTMLInputElement
    const iconSizeInput = document.getElementById('iconSize') as HTMLInputElement
    const tailwindInput = document.getElementById('tailwind') as HTMLInputElement
    const cssTextarea = document.getElementById('css') as HTMLTextAreaElement
    const validationErrors = document.getElementById('validationErrors') as HTMLUListElement
    const sizeLabel = document.getElementById('size-label') as HTMLSpanElement
    const previewImage = document.getElementById('preview-image') as HTMLImageElement
    const loadingSpinner = document.getElementById('loading-spinner') as HTMLDivElement
    const errorContainer = document.getElementById('error-container') as HTMLDivElement
    const retryButton = document.getElementById('retry-button') as HTMLButtonElement
    const downloadButton = document.getElementById('download-button') as HTMLButtonElement
    const outputCode = document.getElementById('output-code') as HTMLOutputElement
    const copyButton = document.getElementById('copy-button') as HTMLButtonElement
    const copyFeedback = document.getElementById('copy-feedback') as HTMLSpanElement
    const outputInputs = document.querySelectorAll<HTMLInputElement>('input[name=output]')

    let config: ImageConfig = { ...DEFAULT_CONFIG }
    let previewObjectUrl = ''

    const getCheckedValue = (name: string) => document.querySelector<HTMLInputElement>(`input[name=${name}]:checked`)?.value ?? ''

    const showOnly = (visible: HTMLElement) => {
        const elements = [loadingSpinner, previewImage, errorContainer]
        elements.forEach((element) => element.classList.toggle('hidden', element !== visible))
    }

    const showValidationErrors = (errors: ValidationError[]) => {
        validationErrors.classList.toggle('hidden', errors.length === 0)
        validationErrors.replaceChildren(
            ...errors.map(({ message }) => {
                const item = document.createElement('li')
                item.textContent = message
                return item
            }),
        )
    }

    const updateOutput = () => {
        outputCode.textContent = OUTPUT_BUILDERS[getCheckedValue('output')]?.(config) ?? ''
        sizeLabel.textContent = `${config.width} × ${config.height} px`
    }

    const updatePreview = async () => {
        const errors = validate(config)
        showValidationErrors(errors)
        if (errors.length > 0) return

        showOnly(loadingSpinner)

        try {
            const response = await fetch(buildPreviewUrl(config))
            if (!response.ok) {
                showOnly(errorContainer)
                return
            }
            URL.revokeObjectURL(previewObjectUrl)
            previewObjectUrl = URL.createObjectURL(await response.blob())
            previewImage.src = previewObjectUrl
            showOnly(previewImage)
        } catch {
            showOnly(errorContainer)
        }
    }

    const debouncedUpdatePreview = debounce(updatePreview, 300)

    const applyConfig = (next: Partial<ImageConfig>) => {
        config = { ...config, ...next }
        updateOutput()
        debouncedUpdatePreview()
    }

    const syncConfig = () =>
        applyConfig({
            width: parseInt(widthInput.value) || 100,
            height: parseInt(heightInput.value) || 100,
            text: textInput.value,
            font: googleFontInput.value || fontSelect.value,
            fontSize: parseInt(fontSizeInput.value) || 0,
            fontWeight: parseInt(fontWeightSelect.value) || 400,
            icon: iconUrlInput.value ? '' : getCheckedValue('icon'),
            iconUrl: iconUrlInput.value,
            iconSize: parseInt(iconSizeInput.value) || 0,
            tailwind: tailwindInput.value,
            css: cssTextarea.value,
        })

    const showFeedback = (message: string) => {
        copyFeedback.textContent = message
        setTimeout(() => {
            copyFeedback.textContent = COPY_LABEL
        }, FEEDBACK_DURATION_MS)
    }

    const colorPicker = setupColorPicker('color', DEFAULT_CONFIG.color, (color) => applyConfig({ color }))
    const bgColorPicker = setupColorPicker('backgroundColor', DEFAULT_CONFIG.backgroundColor, (backgroundColor) => applyConfig({ backgroundColor }))

    document.addEventListener('click', () => {
        colorPicker.close()
        bgColorPicker.close()
    })

    const textFields = [widthInput, heightInput, textInput, fontSizeInput, googleFontInput, iconUrlInput, iconSizeInput, tailwindInput, cssTextarea]
    textFields.forEach((field) => field.addEventListener('input', syncConfig))
    fontWeightSelect.onchange = syncConfig
    iconGroup.onchange = syncConfig
    outputInputs.forEach((input) => input.addEventListener('change', updateOutput))
    retryButton.onclick = updatePreview

    fontSelect.onchange = () => {
        googleFontInput.value = ''
        syncConfig()
    }

    downloadButton.onclick = async () => {
        try {
            const response = await fetch(buildPreviewUrl(config))
            const link = document.createElement('a')
            link.href = URL.createObjectURL(await response.blob())
            link.download = 'icon.png'
            link.click()
            URL.revokeObjectURL(link.href)
        } catch {
            showOnly(errorContainer)
        }
    }

    copyButton.onclick = async () => {
        try {
            await navigator.clipboard.writeText(outputCode.textContent ?? '')
            showFeedback('Copied')
        } catch {
            showFeedback('Failed')
        }
    }

    updateOutput()
}

document.addEventListener('DOMContentLoaded', init)

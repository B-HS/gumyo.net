/** The languages to choose from, by the names that Markdown has for them. */
export const CODE_LANGUAGES = [
    { id: 'bash', label: 'Bash' },
    { id: 'c', label: 'C' },
    { id: 'cpp', label: 'C++' },
    { id: 'csharp', label: 'C#' },
    { id: 'css', label: 'CSS' },
    { id: 'dart', label: 'Dart' },
    { id: 'diff', label: 'Diff' },
    { id: 'dockerfile', label: 'Dockerfile' },
    { id: 'go', label: 'Go' },
    { id: 'graph', label: 'Graph' },
    { id: 'graphql', label: 'GraphQL' },
    { id: 'xml', label: 'HTML, XML' },
    { id: 'java', label: 'Java' },
    { id: 'javascript', label: 'JavaScript' },
    { id: 'json', label: 'JSON' },
    { id: 'kotlin', label: 'Kotlin' },
    { id: 'lua', label: 'Lua' },
    { id: 'makefile', label: 'Makefile' },
    { id: 'markdown', label: 'Markdown' },
    { id: 'mermaid', label: 'Mermaid' },
    { id: 'nginx', label: 'Nginx' },
    { id: 'objectivec', label: 'Objective-C' },
    { id: 'perl', label: 'Perl' },
    { id: 'php', label: 'PHP' },
    { id: 'powershell', label: 'PowerShell' },
    { id: 'python', label: 'Python' },
    { id: 'r', label: 'R' },
    { id: 'ruby', label: 'Ruby' },
    { id: 'rust', label: 'Rust' },
    { id: 'scss', label: 'SCSS' },
    { id: 'sql', label: 'SQL' },
    { id: 'swift', label: 'Swift' },
    { id: 'ini', label: 'TOML, INI' },
    { id: 'typescript', label: 'TypeScript' },
    { id: 'wasm', label: 'WebAssembly' },
    { id: 'yaml', label: 'YAML' },
] as const

export type CodeLanguage = (typeof CODE_LANGUAGES)[number]['id']

const ALIASES: Readonly<Record<string, CodeLanguage>> = {
    'sh': 'bash',
    'shell': 'bash',
    'zsh': 'bash',
    'console': 'bash',
    'c++': 'cpp',
    'cs': 'csharp',
    'c#': 'csharp',
    'docker': 'dockerfile',
    'golang': 'go',
    'gql': 'graphql',
    'html': 'xml',
    'svg': 'xml',
    'js': 'javascript',
    'jsx': 'javascript',
    'mjs': 'javascript',
    'jsonc': 'json',
    'kt': 'kotlin',
    'make': 'makefile',
    'md': 'markdown',
    'objc': 'objectivec',
    'ps1': 'powershell',
    'py': 'python',
    'rb': 'ruby',
    'rs': 'rust',
    'toml': 'ini',
    'ts': 'typescript',
    'tsx': 'typescript',
    'yml': 'yaml',
}

export const MERMAID: CodeLanguage = 'mermaid'
/** Formulas, one in each line. The hub keeps them as a code, like any other. */
export const GRAPH: CodeLanguage = 'graph'

/** The language of a block of code. `null` for plain text, and for one that the app has no colors for. */
export const readCodeLanguage = (value: unknown): CodeLanguage | null => {
    if (typeof value !== 'string') return null
    const name = value.toLowerCase()
    return CODE_LANGUAGES.find(({ id }) => id === name)?.id ?? ALIASES[name] ?? null
}

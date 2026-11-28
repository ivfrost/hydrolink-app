/**
 * Hydrolink's existing light/dark palette is the single source of color values.
 * The Material 3 role set is projected from it so new code can use M3 role
 * names without changing the app's colors or adopting Android wallpaper colors.
 */
const terminal = {
	bg: '#0d1117',
	muted: '#8b949e',
	text: '#c9d1d9',
	debug: '#6e7681',
	info: '#c9d1d9',
	warning: '#d29922',
	error: '#f85149',
	critical: '#ff7b72',
} as const

export const HYDROLINK_COLORS = {
	light: {
		// Surfaces are named for where they sit, so nesting reads directly:
		// page -> raised card -> sunken inset, plus the modal overlay.
		surface: '#f6f8fb',
		surfaceRaised: '#ffffff',
		surfaceSunken: '#f5f7fa',
		surfaceOverlay: '#ffffff',
		scrim: 'rgba(0,0,0,0.5)',
		textPrimary: '#203247',
		textSecondary: '#4d5a66',
		textMuted: '#8a97a8',
		// Boundaries (outline for component edges).
		outline: '#e7ecf2',
		accent: '#4a6a8a',
		accentTint: '#eef2f7',
		iconTint: '#eef2f7',
		fieldBorder: '#c3ccd6',
		gradientStart: '#f4f6f9',
		gradientEnd: '#eef1fb',
		buttonPrimary: '#1b2a3b',
		buttonPrimaryText: '#ffffff',
		buttonSecondary: '#dfe4ea',
		buttonSecondaryText: '#1b2a3b',
		buttonSecondaryBorder: '#d7dee5',
		buttonDestructive: '#c44f3f',
		buttonDestructiveText: '#ffffff',
		buttonDisabled: '#d7dee5',
		buttonDisabledText: '#919da9',

		buttonPrimaryPressed: '#141f2b',
		buttonSecondaryPressed: '#c4cad1',
		buttonTertiaryPressed: '#eef2f7',
		buttonDestructivePressed: '#a83d2f',

		running: '#4a6a8a',
		online: '#1a8f4c',
		warning: '#a16a1c',
		fault: '#ad3b2c',
		offline: '#5d6b7c',
		scheduled: '#2F5B8A',
		scheduleActive: '#1e4a6f',

		runningBg: '#e1ecf6',
		onlineBg: '#dcefe3',
		warningBg: '#FFF6E8',
		faultBg: '#f7f3f3',
		offlineBg: '#e7ecf2',
		scheduledBg: '#e1ecf6',
		scheduleActiveBg: '#E1ECF6',

		runningBorder: '#D7DEE5',
		onlineBorder: '#bfe5cd',
		warningBorder: '#F4E3C8',
		faultBorder: '#F1D5D2',
		offlineBorder: '#DDE2E8',
		scheduledBorder: '#D7DEE5',
		scheduleActiveBorder: '#B9D1E6',
		terminal,
	},

	dark: {
		// Surfaces (see the light-mode note above).
		surface: '#0f1115',
		surfaceRaised: '#1a1e26',
		surfaceSunken: '#1e2430',
		surfaceOverlay: '#1e222a',
		scrim: 'rgba(0,0,0,0.7)',
		textPrimary: '#f8fafc',
		textSecondary: '#94a3b8',
		textMuted: '#64748b',
		outline: '#2a3342',
		accent: '#6ba3e8',
		accentTint: '#1e293b',
		iconTint: 'rgba(107, 163, 232, 0.15)',
		fieldBorder: '#3d4a5c',
		gradientStart: '#1a1e26',
		gradientEnd: '#0f1115',
		buttonPrimary: '#6ba3e8',
		buttonPrimaryText: '#0f1115',
		buttonSecondary: '#2c323f',
		buttonSecondaryText: '#ffffff',
		buttonSecondaryBorder: '#3d4656',
		buttonDestructive: '#e55353',
		buttonDestructiveText: '#ffffff',
		buttonDisabled: '#2c323f',
		buttonDisabledText: '#64748b',

		buttonPrimaryPressed: '#4d85c9',
		buttonSecondaryPressed: '#363d4a',
		buttonTertiaryPressed: '#1e293b',
		buttonDestructivePressed: '#d94f4f',

		running: '#6ba3e8',
		online: '#4ade80',
		warning: '#fbbf24',
		fault: '#f87171',
		offline: '#94A3B8',
		scheduled: '#38bdf8',
		scheduleActive: '#7dd3fc',

		runningBg: 'rgba(107, 163, 232, 0.15)',
		onlineBg: 'rgba(74, 222, 128, 0.15)',
		warningBg: 'rgba(251, 191, 36, 0.15)',
		faultBg: 'rgba(248, 113, 113, 0.15)',
		offlineBg: 'rgba(148, 163, 184, 0.15)',
		scheduledBg: 'rgba(56, 189, 248, 0.15)',
		scheduleActiveBg: 'rgba(56, 189, 248, 0.22)',

		runningBorder: 'rgba(107, 163, 232, 0.3)',
		onlineBorder: 'rgba(74, 222, 128, 0.3)',
		warningBorder: 'rgba(251, 191, 36, 0.3)',
		faultBorder: 'rgba(248, 113, 113, 0.3)',
		offlineBorder: 'rgba(148, 163, 184, 0.3)',
		scheduledBorder: 'rgba(56, 189, 248, 0.3)',
		scheduleActiveBorder: 'rgba(56, 189, 248, 0.45)',
		terminal,
	},
} as const

type TerminalColors = {
	bg: string
	muted: string
	text: string
	debug: string
	info: string
	warning: string
	error: string
	critical: string
}

export type HydrolinkColors = {
	[K in Exclude<keyof (typeof HYDROLINK_COLORS)['light'], 'terminal'>]: string
} & { terminal: TerminalColors }

export type HydrolinkColorKey = Exclude<keyof HydrolinkColors, 'terminal'>

export interface MaterialColors {
	primary: string
	onPrimary: string
	primaryContainer: string
	onPrimaryContainer: string
	inversePrimary: string
	secondary: string
	onSecondary: string
	secondaryContainer: string
	onSecondaryContainer: string
	tertiary: string
	onTertiary: string
	tertiaryContainer: string
	onTertiaryContainer: string
	error: string
	onError: string
	errorContainer: string
	onErrorContainer: string
	background: string
	onBackground: string
	surface: string
	onSurface: string
	surfaceVariant: string
	onSurfaceVariant: string
	surfaceContainerLowest: string
	surfaceContainerLow: string
	surfaceContainer: string
	surfaceContainerHigh: string
	surfaceContainerHighest: string
	inverseSurface: string
	inverseOnSurface: string
	outline: string
	outlineVariant: string
	scrim: string
}

const projectMaterial = (
	palette: HydrolinkColors,
	mode: 'light' | 'dark',
): MaterialColors => ({
	primary: palette.accent,
	onPrimary: palette.buttonPrimaryText,
	primaryContainer: palette.accentTint,
	onPrimaryContainer: palette.textPrimary,
	inversePrimary: palette.accent,
	secondary: palette.textSecondary,
	onSecondary: palette.surface,
	secondaryContainer: palette.buttonSecondary,
	onSecondaryContainer: palette.buttonSecondaryText,
	tertiary: palette.scheduled,
	onTertiary: palette.buttonPrimaryText,
	tertiaryContainer: palette.scheduledBg,
	onTertiaryContainer: palette.scheduleActive,
	error: palette.buttonDestructive,
	onError: palette.buttonDestructiveText,
	errorContainer: palette.faultBg,
	onErrorContainer: palette.fault,
	background: palette.surface,
	onBackground: palette.textPrimary,
	surface: palette.surface,
	onSurface: palette.textPrimary,
	surfaceVariant: palette.surfaceSunken,
	onSurfaceVariant: palette.textSecondary,
	surfaceContainerLowest:
		mode === 'light' ? palette.surfaceRaised : palette.surface,
	surfaceContainerLow: mode === 'light' ? '#FBFCFE' : '#151922',
	surfaceContainer: palette.surfaceRaised,
	surfaceContainerHigh:
		mode === 'light' ? palette.accentTint : palette.surfaceSunken,
	surfaceContainerHighest: palette.outline,
	inverseSurface: palette.textPrimary,
	inverseOnSurface: palette.surface,
	outline: palette.textMuted,
	outlineVariant: palette.outline,
	scrim: palette.scrim,
})

export const HYDROLINK_MATERIAL_COLORS = {
	light: projectMaterial(HYDROLINK_COLORS.light, 'light'),
	dark: projectMaterial(HYDROLINK_COLORS.dark, 'dark'),
} as const

export const ICON_SIZES = {
	small: 20,
	medium: 24,
	large: 28,
	xlarge: 30,
	display: 72,
} as const

import { useMemo } from 'react'
import { useColorScheme } from 'react-native'

import { vars } from 'nativewind'

import { withAlpha } from '@/lib/color'
import {
	BUTTON_COLOR_KEYS,
	GRADIENT_COLOR_KEYS,
	MATERIAL_ROLES,
	STATUS_COLOR_KEYS,
	TERMINAL_COLOR_KEYS,
	kebab,
} from '@/theme/colorKeys'

import {
	HYDROLINK_COLORS,
	HYDROLINK_MATERIAL_COLORS,
	type HydrolinkColorKey,
	type MaterialColors,
} from './materialPalette'

const resolveColors = (mode: 'light' | 'dark'): MaterialColors =>
	HYDROLINK_MATERIAL_COLORS[mode]

export function useMaterialTheme() {
	const scheme = useColorScheme()
	const mode = scheme === 'dark' ? 'dark' : 'light'
	const colors = resolveColors(mode)
	const semantic = HYDROLINK_COLORS[mode]

	const themeVars = useMemo(
		() =>
			vars({
				...Object.fromEntries(
					MATERIAL_ROLES.map((role) => [
						`--color-${kebab(role)}`,
						colors[role as keyof MaterialColors],
					]),
				),
				...Object.fromEntries(
					STATUS_COLOR_KEYS.map((key) => [
						`--color-status-${kebab(key)}`,
						semantic[key as HydrolinkColorKey],
					]),
				),
				...Object.fromEntries(
					BUTTON_COLOR_KEYS.map((key) => [
						`--color-${kebab(key)}`,
						semantic[key as HydrolinkColorKey],
					]),
				),
				...Object.fromEntries(
					GRADIENT_COLOR_KEYS.map((key) => [
						`--color-${kebab(key)}`,
						semantic[key as HydrolinkColorKey],
					]),
				),
				...Object.fromEntries(
					TERMINAL_COLOR_KEYS.map((key) => [
						`--color-terminal-${key}`,
						semantic.terminal[key as keyof typeof semantic.terminal],
					]),
				),
			}),
		[colors, semantic],
	)

	return {
		mode,
		colors,
		semantic,
		vars: themeVars,
		rippleColor: withAlpha(colors.onSurface, 0.2),
		dividerColor: colors.outlineVariant,
	}
}

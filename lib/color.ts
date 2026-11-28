/**
 * Applies an alpha channel to a #RRGGBB or #RRGGBBAA color and returns
 * #RRGGBBAA. Used where React Native props need a concrete ColorValue instead
 * of a NativeWind CSS variable (e.g. ripple and divider colors).
 */
export function withAlpha(color: string, alpha: number): string {
	const rgb = color.slice(0, 7)
	const alphaHex = Math.round(Math.min(Math.max(alpha, 0), 1) * 255)
		.toString(16)
		.padStart(2, '0')

	return `${rgb}${alphaHex}`
}

function channels(hex: string): [number, number, number] {
	const value = Number.parseInt(hex.slice(1, 7), 16)
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function luminance(hex: string): number {
	const linear = channels(hex).map((channel) => {
		const value = channel / 255
		return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
	})
	return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

export function contrastRatio(a: string, b: string): number {
	const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
	return (high + 0.05) / (low + 0.05)
}

/**
 * Blends `color` toward black or white until it reaches `min` contrast against
 * `background`. Returns `color` when it already passes.
 */
export function ensureContrast(
	color: string,
	background: string,
	min = 3,
): string {
	if (contrastRatio(color, background) >= min) return color

	const towardWhite = luminance(background) < 0.5
	const target = towardWhite ? '#ffffff' : '#000000'
	const [r, g, b] = channels(color)
	const [tr, tg, tb] = channels(target)

	for (let step = 1; step <= 20; step++) {
		const mix = step / 20
		const candidate = `#${[r, g, b]
			.map((channel, index) => {
				const targetChannel = [tr, tg, tb][index]
				return Math.round(channel + (targetChannel - channel) * mix)
					.toString(16)
					.padStart(2, '0')
			})
			.join('')}`
		if (contrastRatio(candidate, background) >= min) return candidate
	}

	return target
}

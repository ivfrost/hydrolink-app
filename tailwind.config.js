const tokens = require('./theme/tokens.json')
const {
	MATERIAL_ROLES,
	STATUS_COLOR_KEYS,
	BUTTON_COLOR_KEYS,
	GRADIENT_COLOR_KEYS,
	TERMINAL_COLOR_KEYS,
	kebab,
} = require('./theme/colorKeys')

const px = (value) => `${value}px`

const fontSize = Object.fromEntries(
	Object.entries(tokens.type).map(([name, [size, lineHeight]]) => [
		kebab(name),
		[
			px(size),
			{
				lineHeight: px(lineHeight),
				letterSpacing: px(tokens.tracking[name]),
			},
		],
	]),
)

const borderRadius = Object.fromEntries(
	Object.entries(tokens.radius).map(([name, value]) => [
		`md3-${name}`,
		px(value),
	]),
)

const spacing = Object.fromEntries(
	Object.entries(tokens.spacing).map(([name, value]) => [name, px(value)]),
)

const colors = Object.fromEntries([
	...MATERIAL_ROLES.map((role) => [kebab(role), `var(--color-${kebab(role)})`]),
	...STATUS_COLOR_KEYS.map((key) => [
		`status-${kebab(key)}`,
		`var(--color-status-${kebab(key)})`,
	]),
	...BUTTON_COLOR_KEYS.map((key) => [kebab(key), `var(--color-${kebab(key)})`]),
	...GRADIENT_COLOR_KEYS.map((key) => [
		kebab(key),
		`var(--color-${kebab(key)})`,
	]),
	...TERMINAL_COLOR_KEYS.map((key) => [
		`terminal-${key}`,
		`var(--color-terminal-${key})`,
	]),
])

/** @type {import('tailwindcss').Config} */
module.exports = {
	content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
	presets: [require('nativewind/preset')],
	theme: {
		extend: {
			colors,
			fontSize,
			borderRadius,
			spacing,
		},
	},
	plugins: [],
}

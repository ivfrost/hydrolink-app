// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config')
const expoConfig = require('eslint-config-expo/flat')
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended')
const eslintPluginReactNative = require('eslint-plugin-react-native')

module.exports = defineConfig([
	expoConfig,
	eslintPluginPrettierRecommended,
	{
		plugins: {
			'react-native': eslintPluginReactNative,
		},
		rules: {
			'react-native/no-unused-styles': 'error',
			'prettier/prettier': ['error', require('./.prettierrc.js')],
			'react/no-unescaped-entities': 'off',
			'no-inline-comments': 'error',
		},
	},
	{
		files: ['app/_layout.tsx'],
		rules: {
			// NativeWind's global.css is imported for its side effects only.
			'import/no-unresolved': ['error', { ignore: ['\\.css$'] }],
		},
	},
	{
		ignores: ['dist/*'],
	},
])

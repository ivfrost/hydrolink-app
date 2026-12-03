import { Stack } from 'expo-router'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

export default function Layout() {
	const { colors, mode } = useMaterialTheme()

	return (
		<Stack
			screenOptions={{
				headerShown: true,
				headerTintColor: colors.onBackground,
				statusBarStyle: mode === 'dark' ? 'light' : 'dark',
				animation: 'slide_from_right',
				headerTransparent: true,
				headerShadowVisible: false,
			}}
		>
			<Stack.Screen
				name="onboarding1"
				options={{
					title: 'Welcome',
					headerShown: false,
				}}
			/>
			<Stack.Screen
				name="onboarding2"
				options={{
					title: t('auth.signIn'),
				}}
			/>
			<Stack.Screen
				name="onboarding3"
				options={{
					presentation: 'modal',
					title: '',
					headerLeft: () => null,
				}}
			/>
			<Stack.Screen
				name="onboarding4"
				options={{
					title: t('ui.linkAreaTitle'),
					headerLeft: () => null,
				}}
			/>
		</Stack>
	)
}

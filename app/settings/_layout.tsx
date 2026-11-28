import { Stack } from 'expo-router'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

export default function SettingsLayout() {
	const { colors, mode } = useMaterialTheme()

	return (
		<Stack
			screenOptions={{
				statusBarStyle: mode === 'dark' ? 'light' : 'dark',
				headerShown: true,
				headerShadowVisible: false,
				animation: 'slide_from_right',
				headerTintColor: colors.onBackground,
				contentStyle: {
					backgroundColor: colors.background,
				},
				headerStyle: {
					backgroundColor: colors.background,
				},
			}}
		>
			<Stack.Screen name="profile" options={{ headerTitle: '' }} />
			<Stack.Screen
				name="change-email"
				options={{
					headerTitle: '',
					presentation: 'modal',
					animation: 'slide_from_bottom',
				}}
			/>
			<Stack.Screen
				name="change-password"
				options={{
					headerTitle: '',
					presentation: 'modal',
					animation: 'slide_from_bottom',
				}}
			/>
		</Stack>
	)
}

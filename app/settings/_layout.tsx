import { Stack } from 'expo-router'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

export default function SettingsLayout() {
	const { colors } = useMaterialTheme()

	return (
		<Stack
			screenOptions={{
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

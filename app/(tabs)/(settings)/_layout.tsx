import { Stack } from 'expo-router'

import ConnectivityStatus from '@/components/ui/ConnectivityStatus'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

export default function SettingsLayout() {
	const { colors, mode } = useMaterialTheme()

	return (
		<Stack
			screenOptions={{
				statusBarStyle: mode === 'dark' ? 'light' : 'dark',
				headerStyle: { backgroundColor: colors.background },
				headerTintColor: colors.onBackground,
				contentStyle: { backgroundColor: colors.background },
				headerShadowVisible: false,
			}}
		>
			<Stack.Screen
				name="index"
				options={{
					title: t('tabs.settings'),
					headerRight: () => <ConnectivityStatus />,
				}}
			/>
		</Stack>
	)
}

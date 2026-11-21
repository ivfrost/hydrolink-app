import { Stack } from 'expo-router'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

export default function SchedulesLayout() {
	const { colors } = useMaterialTheme()

	return (
		<Stack
			screenOptions={{
				headerStyle: { backgroundColor: colors.background },
				headerTintColor: colors.onBackground,
				contentStyle: { backgroundColor: colors.background },
				headerShadowVisible: false,
			}}
		>
			<Stack.Screen name="index" options={{ title: t('tabs.schedules') }} />
		</Stack>
	)
}

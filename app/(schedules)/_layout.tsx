import { Stack } from 'expo-router'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

export default function SchedulesLayout() {
	const { colors } = useMaterialTheme()

	return (
		<Stack
			screenOptions={{
				headerTintColor: colors.onBackground,
			}}
		>
			<Stack.Screen
				name="schedules/new"
				options={({ route }) => ({
					headerShown: true,
					headerShadowVisible: false,
					animation: 'slide_from_bottom',
					headerTitle: (route.params as { editDate?: string })?.editDate
						? t('schedules.editScheduleTitle')
						: t('schedules.newScheduleTitle'),
					headerTransparent: true,
					contentStyle: { backgroundColor: colors.background },
					headerStyle: { backgroundColor: 'transparent' },
				})}
			/>
		</Stack>
	)
}

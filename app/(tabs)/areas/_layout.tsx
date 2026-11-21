import { useQuery } from '@tanstack/react-query'
import { Stack, useRouter } from 'expo-router'

import DropdownMenu from '@/components/ui/DropdownMenu'
import { AreaMenuOptionValue, getAreasScreenHeaderOptions } from '@/data/area'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { profileQueryFn } from '@/queries/profile'

export default function AreasLayout() {
	const router = useRouter()
	const { colors } = useMaterialTheme()
	const { data: profile } = useQuery({
		queryKey: ['profile'],
		queryFn: profileQueryFn,
	})
	const isAdmin = Boolean(profile?.roles.includes('ADMIN'))

	return (
		<Stack
			screenOptions={{
				headerStyle: { backgroundColor: colors.background },
				headerTintColor: colors.onBackground,
				contentStyle: { backgroundColor: colors.background },
				headerShadowVisible: false,
			}}
		>
			<Stack.Screen
				name="index"
				options={{
					title: t('tabs.areas'),
					headerRight: isAdmin
						? () => (
								<DropdownMenu
									options={getAreasScreenHeaderOptions()}
									onClick={(option) => {
										if (option === AreaMenuOptionValue.OTAUpdate) {
											router.push('/(area)/areas/OTA-update')
										}
									}}
									iconColor={colors.onBackground}
								/>
							)
						: undefined,
				}}
			/>
		</Stack>
	)
}

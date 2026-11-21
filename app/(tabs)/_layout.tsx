import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import { NativeTabs } from 'expo-router/unstable-native-tabs'

import { useLocalDiscovery } from '@/hooks/useLocalDiscovery'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { withAlpha } from '@/lib/color'

export default function TabsLayout() {
	useLocalDiscovery()
	const { colors, mode } = useMaterialTheme()
	const tabBarBackground =
		mode === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest

	return (
		<NativeTabs
			backgroundColor={tabBarBackground}
			indicatorColor={colors.primaryContainer}
			iconColor={{
				default: colors.onSurfaceVariant,
				selected: colors.primary,
			}}
			tintColor={colors.primary}
			labelStyle={{
				default: { color: colors.onSurfaceVariant },
				selected: { color: colors.primary },
			}}
			labelVisibilityMode="labeled"
			rippleColor={withAlpha(colors.onSurface, 0.2)}
		>
			<NativeTabs.Trigger
				name="(dashboard)"
				accessibilityLabel={t('tabs.dashboard')}
				contentStyle={{ backgroundColor: colors.background }}
			>
				<NativeTabs.Trigger.Label>
					{t('tabs.dashboard')}
				</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }}
					md={{ default: 'dashboard', selected: 'dashboard' }}
				/>
			</NativeTabs.Trigger>

			<NativeTabs.Trigger
				name="(schedules)"
				accessibilityLabel={t('tabs.schedules')}
				contentStyle={{ backgroundColor: colors.background }}
			>
				<NativeTabs.Trigger.Label>
					{t('tabs.schedules')}
				</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					src={{
						default: (
							<NativeTabs.Trigger.VectorIcon
								family={MaterialCommunityIcons}
								name="calendar-blank-outline"
							/>
						),
						selected: (
							<NativeTabs.Trigger.VectorIcon
								family={MaterialCommunityIcons}
								name="calendar-blank"
							/>
						),
					}}
				/>
			</NativeTabs.Trigger>

			<NativeTabs.Trigger
				name="areas"
				accessibilityLabel={t('tabs.areas')}
				contentStyle={{ backgroundColor: colors.background }}
			>
				<NativeTabs.Trigger.Label>{t('tabs.areas')}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					src={{
						default: (
							<NativeTabs.Trigger.VectorIcon
								family={MaterialCommunityIcons}
								name="map-marker-radius-outline"
							/>
						),
						selected: (
							<NativeTabs.Trigger.VectorIcon
								family={MaterialCommunityIcons}
								name="map-marker-radius"
							/>
						),
					}}
				/>
			</NativeTabs.Trigger>

			<NativeTabs.Trigger
				name="(settings)"
				accessibilityLabel={t('tabs.settings')}
				contentStyle={{ backgroundColor: colors.background }}
			>
				<NativeTabs.Trigger.Label>
					{t('tabs.settings')}
				</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{ default: 'gearshape', selected: 'gearshape.fill' }}
					md={{ default: 'settings', selected: 'settings' }}
				/>
			</NativeTabs.Trigger>
		</NativeTabs>
	)
}

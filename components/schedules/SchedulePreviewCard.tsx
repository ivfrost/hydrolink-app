import { Pressable, Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import type { Schedule, TimeWindowResponse } from '@/types/schedule'

function formatDate(iso: string): string {
	const date = new Date(`${iso}T00:00:00`)
	if (Number.isNaN(date.getTime())) return iso
	return date.toLocaleDateString(undefined, {
		weekday: 'long',
		month: 'short',
		day: 'numeric',
	})
}

function formatClock(value: string | null): string {
	return value ? value.slice(0, 5) : '—'
}

function WindowRow({
	window,
	stationName,
	conflict,
}: {
	window: TimeWindowResponse
	stationName: (pin: number) => string
	conflict: boolean
}) {
	const { semantic } = useMaterialTheme()
	const isFixed = window.startType === 'FIXED'
	const timing = isFixed
		? `${t('schedules.at')} ${formatClock(window.fixedTime)}`
		: `${window.offsetMinutes ?? 0} ${t('schedules.minutesFrom')} ${
				window.linkedPin != null
					? stationName(window.linkedPin)
					: t('schedules.anotherWindow')
			}`

	return (
		<View
			className="flex-row items-center gap-3 rounded-md3-sm p-3"
			style={{
				backgroundColor: conflict ? semantic.faultBg : semantic.surfaceSunken,
			}}
		>
			<MaterialCommunityIcons
				name={isFixed ? 'clock-outline' : 'link-variant'}
				size={18}
				color={conflict ? semantic.fault : semantic.textMuted}
			/>
			<View className="flex-1">
				<Text
					numberOfLines={1}
					className="text-body-large font-medium"
					style={{ color: semantic.textPrimary, lineHeight: 20 }}
				>
					{stationName(window.pin)}
				</Text>
				<Text
					numberOfLines={1}
					className="text-body-medium"
					style={{
						color: conflict ? semantic.fault : semantic.textSecondary,
					}}
				>
					{timing} · {window.durationMinutes} {t('schedules.minutes')}
					{conflict ? ` · ${t('schedules.overlapsAnotherWindow')}` : ''}
				</Text>
			</View>
			{conflict && (
				<MaterialCommunityIcons
					name="alert-circle-outline"
					size={18}
					color={semantic.fault}
				/>
			)}
		</View>
	)
}

export default function SchedulePreviewCard({
	schedule,
	stationName,
	onPress,
}: {
	schedule: Schedule
	stationName: (pin: number) => string
	onPress?: () => void
}) {
	const { colors, mode, rippleColor } = useMaterialTheme()
	const conflictIds = new Set(schedule.conflictingWindowIds)
	const raisedBackground =
		mode === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest

	return (
		<Pressable
			onPress={onPress}
			disabled={!onPress}
			android_ripple={onPress ? { color: rippleColor } : undefined}
			unstable_pressDelay={80}
			style={{ borderRadius: 16, overflow: 'hidden' }}
		>
			<View
				className="gap-4 rounded-md3-lg px-4 py-4"
				style={{ backgroundColor: raisedBackground }}
			>
				<View className="flex-row items-center gap-3">
					<View
						className="items-center justify-center rounded-md3-md"
						style={{
							width: 38,
							height: 38,
							backgroundColor: colors.primaryContainer,
						}}
					>
						<MaterialCommunityIcons
							name="calendar-clock"
							size={20}
							color={colors.primary}
						/>
					</View>
					<View className="flex-1 gap-1">
						<Text
							numberOfLines={1}
							className="text-body-large font-medium text-on-background"
						>
							{formatDate(schedule.date)}
						</Text>
						<Text className="text-body-medium text-outline">
							{schedule.windows.length}{' '}
							{schedule.windows.length === 1
								? t('schedules.window')
								: t('schedules.windows')}
						</Text>
					</View>
				</View>

				{schedule.windows.length === 0 ? (
					<Text className="text-body-medium text-on-surface-variant">
						{t('schedules.noWindowsForDay')}
					</Text>
				) : (
					<View className="gap-2">
						{schedule.windows.map((window) => (
							<WindowRow
								key={window.id}
								window={window}
								stationName={stationName}
								conflict={conflictIds.has(window.id)}
							/>
						))}
					</View>
				)}
			</View>
		</Pressable>
	)
}

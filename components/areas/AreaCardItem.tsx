import { useEffect, useState, type ReactNode } from 'react'
import { Text, View } from 'react-native'

import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons'

import Badge from '@/components/ui/Badge'
import CardItem from '@/components/ui/CardItem'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { AreaMqttData, Station, StationSchedule } from '@/types/area'
import { formatRelativeFromEpochStr } from '@/utils/formatRelativeTime'

export interface AreaCardItemProps {
	title: string
	subtitle: string | ReactNode
	online: boolean
	updating?: boolean
	ota?: AreaMqttData['ota']
	activeSolenoid?: Station | undefined
	activeFertilizers?: Station[] | undefined
	sensors?: Station[] | undefined
	schedules?: StationSchedule[] | undefined
	local?: boolean
	onPress?: () => void
}

// How often to refresh relative ("time ago") labels while the card is visible.
const RELATIVE_TIME_REFRESH_MS = 30_000

const STATION_NAME = (station: Station) =>
	station.name?.trim()
		? station.name
		: t('stations.stationFallback').replace('{value}', String(station.id + 1))

function formatElapsedDuration(ms: number): string {
	const totalMinutes = Math.floor(Math.max(0, ms) / 60000)
	if (totalMinutes < 1) return t('duration.lessThanMinute')
	const days = Math.floor(totalMinutes / 1440)
	const hours = Math.floor((totalMinutes % 1440) / 60)
	const minutes = totalMinutes % 60
	if (days > 0) {
		return hours > 0
			? t('duration.daysHours')
					.replace('{days}', String(days))
					.replace('{hours}', String(hours))
			: t('duration.days').replace('{days}', String(days))
	}
	if (hours > 0) {
		return minutes > 0
			? t('duration.hoursMinutes')
					.replace('{hours}', String(hours))
					.replace('{minutes}', String(minutes))
			: t('duration.hours').replace('{hours}', String(hours))
	}
	return t('duration.minutes').replace('{minutes}', String(minutes))
}

// How long the station has been running. Manual runs carry their own start
// time; scheduled runs use the current schedule start. Returns null when no
// start time is known so callers can omit the "Running for X" part.
function runningDurationLabel(station: Station, now: number): string | null {
	const manualStart = station.status.manualOverride?.start
	if (manualStart) return formatElapsedDuration(now - manualStart)
	const scheduleStart = station.schedules[1]?.start
	if (scheduleStart) {
		return formatElapsedDuration(now - new Date(scheduleStart).getTime())
	}
	return null
}

function causeLabel(station: Station): string {
	switch (station.status.cause) {
		case 'Manual':
			return t('status.manualMode')
		case 'Sensor':
			return t('status.sensorTriggered')
		case 'Schedule':
			return t('status.scheduled')
		default:
			return t('status.unknownCause')
	}
}

function formatScheduleRange(schedule: StationSchedule): string {
	if (!schedule.start || !schedule.end) return t('common.unknown')
	return `${formatRelativeFromEpochStr(schedule.start)} - ${formatRelativeFromEpochStr(
		schedule.end,
	)}`
}

function ScheduleRow({
	label,
	icon,
	schedule,
	active = false,
}: {
	label: string
	icon: keyof typeof MaterialCommunityIcons.glyphMap
	schedule: StationSchedule
	active?: boolean
}) {
	const { colors, semantic } = useMaterialTheme()
	const raisedBackground = colors.surfaceContainer

	return (
		<View
			className="mt-3 flex-row items-center gap-2 rounded-md3-sm p-2"
			style={{
				backgroundColor: active ? semantic.scheduleActiveBg : raisedBackground,
				borderWidth: active ? 1 : 0,
				borderColor: active ? semantic.scheduleActiveBorder : 'transparent',
			}}
		>
			<MaterialCommunityIcons
				name={icon}
				size={16}
				color={active ? semantic.scheduleActive : semantic.textMuted}
			/>
			<Text
				className="flex-1 text-body-medium"
				style={{
					color: active ? semantic.scheduleActive : semantic.textSecondary,
					fontWeight: active ? '600' : '400',
				}}
			>
				{label}: {formatScheduleRange(schedule)}
			</Text>
		</View>
	)
}

// Static pill shown next to the active solenoid name.
function RunningPill({
	color,
	borderColor,
}: {
	color: string
	borderColor: string
}) {
	const { colors } = useMaterialTheme()
	const raisedBackground = colors.surfaceContainer

	return (
		<View
			className="flex-row items-center gap-1 rounded-md3-full border px-2 py-1"
			style={{
				backgroundColor: raisedBackground,
				borderColor,
			}}
		>
			<MaterialCommunityIcons name="play" size={11} color={color} />
			<Text
				className="text-label-medium font-medium"
				style={{ color: colors.onSurface, paddingEnd: 4 }}
			>
				{t('status.running')}
			</Text>
		</View>
	)
}

export function UpdatingLabel({ ota }: { ota?: AreaMqttData['ota'] }) {
	const label = (() => {
		switch (ota?.state) {
			case 'available':
				return t('firmware.stateAvailable')
			case 'downloading':
				return ota.pct != null
					? `${t('firmware.stateDownloading')} ${Math.round(ota.pct)}%`
					: t('firmware.stateDownloading')
			case 'verifying':
				return t('firmware.stateVerifying')
			case 'applied':
				return t('firmware.stateApplied')
			case 'failed':
				return t('firmware.stateFailed')
			default:
				return t('status.updating')
		}
	})()

	return (
		<Text className="text-body-medium font-medium text-on-surface-variant">
			{label}
		</Text>
	)
}

export default function AreaCardItem({
	title,
	subtitle,
	online,
	updating = false,
	ota,
	activeSolenoid,
	activeFertilizers,
	sensors,
	schedules,
	local = false,
	onPress,
}: AreaCardItemProps) {
	const { semantic } = useMaterialTheme()
	const currentSchedule = schedules?.[1]
	const pastSchedule = schedules?.[0]
	const futureSchedule = schedules?.[2]

	// Keep a `now` timestamp updated on a timer so relative labels and the
	// progress bar stay accurate while the card is visible. Updated inside
	// callbacks (never synchronously in the effect body) so renders stay pure.
	const [now, setNow] = useState(0)
	useEffect(() => {
		const initial = setTimeout(() => setNow(Date.now()), 0)
		const id = setInterval(() => setNow(Date.now()), RELATIVE_TIME_REFRESH_MS)
		return () => {
			clearTimeout(initial)
			clearInterval(id)
		}
	}, [])

	// Accent colors follow the trigger cause so the "why" of a run is glanceable.
	const accent =
		activeSolenoid?.status.cause === 'Sensor'
			? {
					color: semantic.online,
					bg: semantic.onlineBg,
					border: semantic.onlineBorder,
				}
			: activeSolenoid?.status.cause === 'Schedule'
				? {
						color: semantic.scheduled,
						bg: semantic.scheduledBg,
						border: semantic.scheduledBorder,
					}
				: {
						color: semantic.running,
						bg: semantic.runningBg,
						border: semantic.runningBorder,
					}

	// Manual runs carry a duration; derive progress + remaining for the bar.
	const manualOverride = activeSolenoid?.status.manualOverride
	const progressPct =
		manualOverride?.start &&
		manualOverride.end &&
		manualOverride.end > manualOverride.start
			? Math.min(
					100,
					Math.max(
						0,
						((now - manualOverride.start) /
							(manualOverride.end - manualOverride.start)) *
							100,
					),
				)
			: 0
	const remainingMs = manualOverride?.end
		? Math.max(0, manualOverride.end - now)
		: 0
	// How long the running solenoid has been running, if a start time is known.
	const runningFor = activeSolenoid
		? runningDurationLabel(activeSolenoid, now)
		: null
	return (
		<CardItem
			title={title}
			subtitle={updating ? <UpdatingLabel ota={ota} /> : subtitle}
			icon={
				updating ? 'update' : online ? 'map-marker-check' : 'map-marker-off'
			}
			statusColor={updating || online ? semantic.online : semantic.fault}
			statusBg={updating || online ? semantic.onlineBg : semantic.faultBg}
			onPress={onPress}
			rightElement={
				onPress && (
					<View className="flex-row items-center gap-1">
						{local && (
							<Text className="text-body-small font-medium text-on-surface-variant">
								{t('areas.local')}
							</Text>
						)}
						<MaterialIcons
							name="chevron-right"
							size={22}
							color={semantic.textMuted}
						/>
					</View>
				)
			}
			bottomElement={
				!updating &&
				(activeSolenoid ||
					pastSchedule ||
					currentSchedule ||
					futureSchedule) ? (
					<>
						{activeSolenoid && (
							<>
								{/* Currently running solenoid */}
								<View className="rounded-md3-sm bg-surface-container p-4 dark:bg-surface-container-high">
									<View className="flex-row items-start justify-between gap-3">
										<Text
											numberOfLines={1}
											className="shrink text-body-large font-medium"
											style={{ color: accent.color }}
										>
											{STATION_NAME(activeSolenoid)}
										</Text>
										<RunningPill
											color={accent.color}
											borderColor={accent.border}
										/>
									</View>
									<Text className="mt-1 text-body-medium text-on-surface-variant">
										{causeLabel(activeSolenoid)}
										{runningFor
											? ` • ${t('status.runningFor').replace('{duration}', runningFor)}`
											: ''}
									</Text>

									{manualOverride?.start &&
										manualOverride.end &&
										manualOverride.end > now && (
											<View className="mt-2">
												<View
													style={{
														height: 4,
														borderRadius: 2,
														backgroundColor: accent.border,
														overflow: 'hidden',
													}}
												>
													<View
														style={{
															width: `${progressPct}%`,
															height: '100%',
															borderRadius: 2,
															backgroundColor: accent.color,
														}}
													/>
												</View>
												<Text className="mt-1 text-body-small text-on-surface-variant">
													{t('status.endsIn').replace(
														'{duration}',
														formatElapsedDuration(remainingMs),
													)}
												</Text>
											</View>
										)}
								</View>
								{/* Running fertilizers */}
								{activeFertilizers && activeFertilizers.length > 0 && (
									<View className="mt-3 flex-row flex-wrap gap-2">
										{activeFertilizers?.map((fertilizer) => (
											<Badge
												icon="sprout"
												key={`fertilizer-${fertilizer.id}`}
												text={[
													STATION_NAME(fertilizer),
													runningDurationLabel(fertilizer, now),
												]
													.filter(Boolean)
													.join(' · ')}
												color={semantic.running}
												borderColor={semantic.runningBorder}
												backgroundColor={semantic.runningBg}
											/>
										))}
									</View>
								)}
							</>
						)}
						{pastSchedule && (
							<ScheduleRow
								label={t('areas.last')}
								icon="history"
								schedule={pastSchedule}
							/>
						)}
						{currentSchedule && (
							<ScheduleRow
								label={t('areas.current')}
								icon="timer-play-outline"
								schedule={currentSchedule}
								active
							/>
						)}
						{futureSchedule && (
							<ScheduleRow
								label={t('areas.next')}
								icon="calendar-clock-outline"
								schedule={futureSchedule}
							/>
						)}
					</>
				) : null
			}
		></CardItem>
	)
}

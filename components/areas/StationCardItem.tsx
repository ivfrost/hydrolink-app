import { useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'

import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons'

import { isRelayStation, STATION_TYPE_LABEL } from '@/data/area'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { ManualOverride, Station, StationType } from '@/types/area'

import Badge from '../ui/Badge'
import Button from '../ui/Button'
import CardItem from '../ui/CardItem'
import DurationControl from '../ui/DurationControl'
import Input from '../ui/Input'
import { showToast } from '@/utils/toast'

export const STATION_TYPE_ICON: Record<
	StationType,
	React.ComponentProps<typeof MaterialCommunityIcons>['name']
> = {
	Solenoid: 'valve',
	FertilizerPump: 'water-pump',
	CaudalSensor: 'gauge',
	HumiditySensor: 'water-percent',
	Unknown: 'help-circle-outline',
}

export interface StationCardItemProps {
	station: Station
	isActive?: boolean
	isLoading: boolean
	isActionDisabled?: boolean
	manualOverride?: ManualOverride
	onDrag?: () => void
	onActionPress?: (action: 'Start' | 'Stop', durationMs: number) => void
	onDataChange?: (
		field: 'name' | 'description' | 'imageUrl',
		stationId: number,
		newValue: string,
	) => void
	/** Commits a field immediately (MQTT + state machine), used by the
	 *  inline confirm button (on press). */
	onFieldCommit?: (
		field: 'name' | 'description' | 'imageUrl',
		value: string,
	) => void | Promise<void>
	/** Original name from the live station, used to show the confirm button only
	 *  when the draft name differs. */
	initialName?: string
	isEditable?: boolean
	isMqttEditable?: boolean
}

export default function StationCardItem({
	station,
	isActive = false,
	isLoading,
	isActionDisabled = true,
	manualOverride,
	onDrag,
	onActionPress,
	onDataChange,
	onFieldCommit,
	initialName,
	isMqttEditable = false,
}: StationCardItemProps) {
	const { colors, semantic } = useMaterialTheme()
	const [minutes, setMinutes] = useState(15)

	// Role is fixed by the SKU. Only relay stations get start/stop or a timer.
	const isReadOnly = !isRelayStation(station)

	const isRunning = station.status.state === 'Running'
	// A manual override only counts as an active countdown while the station is
	// actually running. The ESP may leave a stale `active` flag after a Stop, so
	// an idle station never shows a countdown or a stop button.
	const isOverrideActive =
		isRunning && !!(manualOverride?.active && manualOverride.end)

	const buttonVariant = isRunning ? 'destructive' : 'primary'
	const actionIcon = isRunning ? 'stop' : 'play'
	const headingIcon =
		station.type !== 'Unknown'
			? STATION_TYPE_ICON[station.type]
			: station.role === 'sensor'
				? 'gauge'
				: 'valve'
	const typeLabel =
		station.type !== 'Unknown'
			? STATION_TYPE_LABEL[station.type]
			: station.role === 'sensor'
				? t('stations.roleSensor')
				: station.role === 'relay'
					? t('stations.roleRelay')
					: t('stations.unknown')
	const isBlockedSolenoid =
		station.type === 'Solenoid' && !isRunning && isActionDisabled

	const stationLabel = `Station ${station.id + 1}`
	const handleActionPress = () => {
		if (isActionDisabled) {
			if (station.type === 'Solenoid' && !isRunning) {
				showToast({
					title: 'Stop the running solenoid first',
					preset: 'none',
				})
			}
			return
		}

		onActionPress?.(isRunning ? 'Stop' : 'Start', minutes * 60 * 1000)
	}

	return (
		<View style={{ elevation: isActive ? 20 : 0, overflow: 'visible' }}>
			<TouchableOpacity
				onLongPress={onDrag}
				disabled={isActive}
				activeOpacity={0.9}
				className="flex-row items-start gap-2"
				style={{
					marginLeft: onDrag ? -4 : 0,
				}}
			>
				{!!onDrag && (
					<MaterialIcons
						name="drag-indicator"
						size={22}
						color={semantic.textMuted}
						style={{ marginRight: 4, marginTop: 24 }}
					/>
				)}
				<CardItem
					title={
						isMqttEditable ? stationLabel : station.name?.trim() || stationLabel
					}
					titleFontWeight="600"
					verticalPadding={16}
					hideTitle={isMqttEditable}
					subtitle={
						isMqttEditable
							? `${t('stations.pin')} ${station.id}`
							: `${t('stations.pin')} ${station.id} · ${station.status.state === 'Running' ? t('status.running') : station.status.state === 'Idle' ? t('status.idle') : t('status.unknown')}`
					}
					icon={headingIcon}
					statusColor={
						station.status.state === 'Running'
							? semantic.running
							: semantic.offline
					}
					statusBg={
						station.status.state === 'Running'
							? semantic.runningBg
							: semantic.offlineBg
					}
					rightElement={
						isMqttEditable ? (
							// Station type is fixed by the manufacturer for each SKU;
							// it is shown here but cannot be changed from the app.
							<Badge
								text={typeLabel}
								color={semantic.textSecondary}
								backgroundColor={''}
								borderColor={colors.outlineVariant}
							/>
						) : isReadOnly ? (
							// Sensors are read-only; a live reading will be
							// shown here in the future.
							<Text className="text-body-medium text-outline">—</Text>
						) : (
							<Button
								modifier={['iconOnly']}
								variant={buttonVariant}
								disabled={isLoading || isReadOnly || isBlockedSolenoid}
								allowDisabledPress={isBlockedSolenoid}
								loading={isLoading}
								icon={
									<MaterialCommunityIcons
										name={actionIcon}
										size={26}
										color={
											isBlockedSolenoid ? semantic.buttonDisabledText : 'white'
										}
									/>
								}
								onPress={handleActionPress}
							/>
						)
					}
					bottomElement={
						isMqttEditable ? (
							<View className="gap-3">
								<View className="flex-row items-center gap-1">
									<View className="flex-1">
										<Input
											label={t('stations.name')}
											value={station.name ?? ''}
											labelBackground={semantic.surfaceRaised}
											onChangeText={(text) =>
												onDataChange?.('name', station.id, text)
											}
										/>
									</View>
									{onFieldCommit && station.name !== initialName && (
										<Button
											variant="confirm"
											onPress={() => onFieldCommit('name', station.name ?? '')}
										/>
									)}
								</View>
							</View>
						) : (
							<View
								className="flex-row items-end justify-between gap-2"
								style={{ minHeight: 38 }}
							>
								<Badge
									text={typeLabel}
									color={semantic.textSecondary}
									backgroundColor={''}
									borderColor={colors.outlineVariant}
								/>

								{!isReadOnly && !isActionDisabled && (
									<DurationControl
										endTimestamp={
											isOverrideActive ? manualOverride.end : undefined
										}
										onDurationChange={setMinutes}
										disabled={isLoading}
									/>
								)}
							</View>
						)
					}
				/>
			</TouchableOpacity>
		</View>
	)
}

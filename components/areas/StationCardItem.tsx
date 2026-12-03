import { useRef, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'

import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons'
import { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types'

import { isRelayStation } from '@/data/area'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { Station } from '@/types/area'
import { showToast } from '@/utils/toast'

import Button from '../ui/Button'
import CardItem from '../ui/CardItem'
import Input from '../ui/Input'
import StationActionSheet from './StationActionSheet'

export interface StationCardItemProps {
	station: Station
	isActive?: boolean
	isLoading: boolean
	isActionDisabled?: boolean
	onDrag?: () => void
	onActionPress?: (action: 'Start' | 'Stop', durationMs: number) => void
	onDataChange?: (
		field: 'name' | 'description' | 'imageUrl',
		stationId: number,
		newValue: string,
	) => void
	isEditable?: boolean
	isEditing?: boolean
}

export default function StationCardItem({
	station,
	isActive = false,
	isLoading,
	isActionDisabled = true,
	onDrag,
	onActionPress,
	onDataChange,
	isEditing = false,
}: StationCardItemProps) {
	const { semantic } = useMaterialTheme()
	const [minutes, setMinutes] = useState(15)
	const [actionMode, setActionMode] = useState<'start' | 'stop'>('start')
	const actionSheetRef = useRef<BottomSheetMethods | null>(null)

	// Role is fixed by the SKU. Only relay stations get start/stop or a timer.
	const isReadOnly = !isRelayStation(station)

	const isRunning = station.status.state === 'Running'
	const buttonVariant = isRunning ? 'destructive' : 'primary'
	const actionIcon = isRunning ? 'stop' : 'play'
	const isBlockedSolenoid =
		station.type === 'Solenoid' && !isRunning && isActionDisabled

	const stationLabel = t('stations.stationFallback').replace(
		'{value}',
		String(station.id + 1),
	)
	const handleActionPress = () => {
		if (isActionDisabled) {
			if (station.type === 'Solenoid' && !isRunning) {
				showToast({
					title: t('ui.stopSolenoidFirst'),
					preset: 'none',
				})
			}
			return
		}

		setActionMode(isRunning ? 'stop' : 'start')
		actionSheetRef.current?.snapToIndex(0)
	}

	return (
		<View style={{ elevation: isActive ? 20 : 0, overflow: 'visible' }}>
			<TouchableOpacity
				onLongPress={onDrag}
				disabled={isActive}
				activeOpacity={0.9}
				className={`flex-row ${onDrag ? 'items-center gap-1' : 'items-start'}`}
				style={{
					marginLeft: onDrag ? -4 : 0,
				}}
			>
				{!!onDrag && (
					<MaterialIcons
						name="drag-indicator"
						size={22}
						color={semantic.textMuted}
					/>
				)}
				<CardItem
					title={
						isEditing ? stationLabel : station.name?.trim() || stationLabel
					}
					titleFontWeight="600"
					verticalPadding={16}
					subtitle={
						isEditing
							? undefined
							: station.status.state === 'Running'
								? t('status.running')
								: station.status.state === 'Idle'
									? t('status.idle')
									: t('status.unknown')
					}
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
						isEditing ? null : isReadOnly ? (
							// Sensors are read-only; a live reading will be
							// shown here in the future.
							<Text className="text-body-medium text-outline">—</Text>
						) : (
							<Button
								modifier={['iconOnly']}
								variant={buttonVariant}
								accessibilityLabel={
									isRunning ? t('ui.stopAction') : t('ui.startAction')
								}
								disabled={isLoading || isReadOnly || isBlockedSolenoid}
								allowDisabledPress={isBlockedSolenoid}
								loading={isLoading}
								icon={
									<MaterialCommunityIcons
										name={actionIcon}
										size={26}
										color={
											isBlockedSolenoid
												? semantic.buttonDisabledText
												: isRunning
													? semantic.buttonDestructiveText
													: semantic.buttonPrimaryText
										}
									/>
								}
								onPress={handleActionPress}
							/>
						)
					}
					bottomElement={
						isEditing ? (
							<Input
								label={t('stations.name')}
								value={station.name ?? ''}
								labelBackground={semantic.surfaceRaised}
								onChangeText={(text) =>
									onDataChange?.('name', station.id, text)
								}
							/>
						) : null
					}
				/>
			</TouchableOpacity>

			<StationActionSheet
				sheetRef={actionSheetRef}
				mode={actionMode}
				minutes={minutes}
				onMinutesChange={setMinutes}
				onConfirm={() =>
					onActionPress?.(
						actionMode === 'start' ? 'Start' : 'Stop',
						minutes * 60 * 1000,
					)
				}
			/>
		</View>
	)
}

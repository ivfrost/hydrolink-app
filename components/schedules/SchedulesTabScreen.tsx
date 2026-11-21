import { Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'

import { useLinkAreaSheet } from '@/components/areas/LinkAreaSheetProvider'
import { useAreaMqttData } from '@/hooks/useAreaMqttData'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { AreaDbData } from '@/types/area'
import { Schedule } from '@/types/schedule'

import ScrollView from '../layout/ScrollView'
import StatusScreen from '../status/StatusScreen'
import Button from '../ui/Button'
import { Picker } from '../ui/Picker'
import SchedulePreviewCard from './SchedulePreviewCard'

export interface SchedulesTabScreenProps {
	schedules: Schedule[]
	areas: AreaDbData[]
	onCreateNewSchedule: () => void
	onEditSchedule: (date: string) => void
	selectedAreaKey: string | null
	onSelectArea: (areaKey: string) => void
}
export default function SchedulesTabScreen({
	schedules,
	areas,
	onCreateNewSchedule,
	onEditSchedule,
	selectedAreaKey,
	onSelectArea,
}: SchedulesTabScreenProps) {
	const { semantic } = useMaterialTheme()
	const { open: openLinkArea } = useLinkAreaSheet()
	const { allStations } = useAreaMqttData(selectedAreaKey ?? undefined)

	// Map a window's pin to the live station name, falling back to an index label.
	const stationName = (pin: number) =>
		allStations.find((station) => station.id === pin)?.name ||
		t('stations.stationFallback').replace('{value}', String(pin + 1))

	// Match the Areas tab's empty state so linking a device starts from the
	// same screen in both tabs.
	if (areas.length === 0) {
		return (
			<StatusScreen
				variant="missing-data"
				icon="map-marker-off-outline"
				title={t('schedules.noAreasTitle')}
				customContent={
					<Text className="text-center text-body-large text-on-surface-variant">
						{t('schedules.linkAreaHint')}
					</Text>
				}
				buttonLabel={t('schedules.addArea')}
				buttonIcon={
					<MaterialCommunityIcons
						name="link-plus"
						size={22}
						color={semantic.buttonPrimaryText}
					/>
				}
				onButtonPress={openLinkArea}
			/>
		)
	}

	return (
		<ScrollView
			tabScreen
			fab={
				areas.length > 0 &&
				selectedAreaKey && (
					<Button
						modifier={['fab']}
						icon="add"
						extraStyles={{
							position: 'absolute',
							right: 0,
							bottom: 0,
						}}
						onPress={onCreateNewSchedule}
					/>
				)
			}
		>
			<View className="gap-1">
				<Text className="px-1 text-body-small font-medium text-on-surface-variant">
					{t('schedules.area')}
				</Text>
				<Picker
					modifier={['full', 'tall', 'outlined']}
					placeholder={t('schedules.selectArea')}
					options={areas.map((area) => ({
						label: area.friendlyName ?? area.key,
						value: area.key,
					}))}
					selectedValue={selectedAreaKey}
					onValueChange={onSelectArea}
				/>
			</View>
			{!selectedAreaKey ? (
				<Text className="px-2 text-body-medium text-on-surface-variant">
					{t('schedules.selectAreaHint')}
				</Text>
			) : null}
			{selectedAreaKey && (
				<View className="gap-2">
					<Text className="px-1 text-title-medium font-medium text-on-background">
						{t('schedules.schedules')}
					</Text>
					{schedules.length === 0 ? (
						<Text className="px-1 py-2 text-body-medium text-on-surface-variant">
							{t('schedules.noSchedulesHint')}
						</Text>
					) : (
						<View className="gap-5">
							{schedules.map((schedule) => (
								<SchedulePreviewCard
									key={schedule.id}
									schedule={schedule}
									stationName={stationName}
									onPress={() => onEditSchedule(schedule.date)}
								/>
							))}
						</View>
					)}
				</View>
			)}
		</ScrollView>
	)
}

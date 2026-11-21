import { View } from 'react-native'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { AreaUpdatePayload } from '@/types/area'

import EditableInfoCardItem from '../ui/EditableInfoCardItem'

interface EditableAreaInfoCardProps {
	friendlyName?: string
	locationLabel?: string
	locationCoordinates?: string
	description?: string
	onInfoChange: (field: keyof AreaUpdatePayload, value: string) => void
	initialValues?: Partial<Record<keyof AreaUpdatePayload, string>>
	onFieldConfirm?: (field: string, value: string) => void
	confirmingField?: string | null
}

export function EditableAreaInfoCard({
	friendlyName,
	locationLabel,
	description,
	onInfoChange,
	initialValues,
	onFieldConfirm,
	confirmingField,
}: EditableAreaInfoCardProps) {
	const { colors, mode } = useMaterialTheme()
	const raisedBackground =
		mode === 'dark' ? colors.surfaceContainer : colors.surfaceContainerLowest

	return (
		<View
			className="w-full overflow-hidden rounded-md3-lg"
			style={{
				backgroundColor: raisedBackground,
				elevation: 0,
			}}
		>
			{friendlyName !== undefined && (
				<EditableInfoCardItem
					label={t('profile.areaName')}
					text={friendlyName}
					onChangeText={(value) => onInfoChange('friendlyName', value)}
					editable
					maxLength={40}
					icon="label-outline"
					error={undefined}
					initialValue={initialValues?.friendlyName}
					onConfirm={
						onFieldConfirm
							? (v) => onFieldConfirm('friendlyName', v)
							: undefined
					}
					confirmLoading={confirmingField === 'friendlyName'}
				/>
			)}

			{description !== undefined && (
				<EditableInfoCardItem
					label={t('profile.areaDescription')}
					text={description}
					onChangeText={(value) => onInfoChange('description', value)}
					editable
					multiline
					numberOfLines={3}
					textAlignVertical="top"
					maxLength={255}
					icon="text-box-outline"
					error={undefined}
					initialValue={initialValues?.description}
					onConfirm={
						onFieldConfirm ? (v) => onFieldConfirm('description', v) : undefined
					}
					confirmLoading={confirmingField === 'description'}
				/>
			)}

			{locationLabel !== undefined && (
				<View className="w-full">
					<EditableInfoCardItem
						label={t('profile.areaLocation')}
						text={locationLabel}
						onChangeText={(value) => onInfoChange('locationLabel', value)}
						editable
						maxLength={255}
						icon="map-marker-outline"
						error={undefined}
						initialValue={initialValues?.locationLabel}
						onConfirm={
							onFieldConfirm
								? (v) => onFieldConfirm('locationLabel', v)
								: undefined
						}
						confirmLoading={confirmingField === 'locationLabel'}
					/>
				</View>
			)}
		</View>
	)
}

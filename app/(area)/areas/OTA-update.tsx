import { useState } from 'react'
import { Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useMutation } from '@tanstack/react-query'
import * as Burnt from 'burnt'
import * as DocumentPicker from 'expo-document-picker'

import KeyboardAwareScrollView from '@/components/layout/KeyboardAwareScrollView'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { Picker } from '@/components/ui/Picker'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { firmwareUploadFn } from '@/mutations/storage'
import { AppError } from '@/types/api'
import { FileUploadPayload } from '@/types/storage'

export default function AdminBinUpload() {
	const { colors } = useMaterialTheme()
	const [file, setFile] = useState<FileUploadPayload | null>(null)
	const [version, setVersion] = useState('')
	const [forceInstall, setForceInstall] = useState(false)
	const technicalNameOptions = [
		{ label: 'hydrolink-core-1', value: 'hydrolink-core-1' },
	]
	const [technicalName, setTechnicalName] = useState<
		(typeof technicalNameOptions)[number]['value']
	>(technicalNameOptions[0].value)

	const { mutateAsync: uploadFirmwareAsync, isPending: isUploadingFirmware } =
		useMutation({
			mutationKey: ['uploadFirmware'],
			mutationFn: ({
				payload,
				technicalName,
				version,
			}: {
				payload: FileUploadPayload
				technicalName: string
				version: string
			}) => firmwareUploadFn(payload, technicalName, version),
			onError: (error: AppError) => {
				Burnt.toast({
					title:
						error.code === 'UNKNOWN_ERROR'
							? 'Firmware upload failed'
							: error.message,
					preset: 'error',
				})
			},
			onSuccess: () => {
				Burnt.toast({
					title: 'Firmware uploaded successfully',
					preset: 'done',
				})
			},
		})

	const pickFile = async () => {
		try {
			const result = await DocumentPicker.getDocumentAsync({
				type: ['application/octet-stream', 'application/x-binary', '*/*'],
				copyToCacheDirectory: true,
				multiple: false,
			})

			if (result.canceled || result.assets.length === 0) return

			const asset = result.assets[0]

			if (!asset.name.toLowerCase().endsWith('.bin')) {
				Burnt.toast({
					title: 'Please select a .bin firmware file',
					preset: 'error',
				})
				return
			}

			setFile({
				uri: asset.uri,
				name: asset.name,
				type: 'application/octet-stream',
				forceInstall,
			})
		} catch (error) {
			console.error('Error picking document:', error)
			Burnt.toast({
				title: 'Failed to pick firmware file',
				preset: 'error',
			})
		}
	}

	const handleUpload = async () => {
		if (!file) {
			Burnt.toast({
				title: 'Select a firmware .bin file first',
				preset: 'error',
			})
			return
		}
		if (!technicalName.trim()) {
			Burnt.toast({ title: 'Technical name is required', preset: 'error' })
			return
		}
		if (!version.trim()) {
			Burnt.toast({ title: 'Version is required', preset: 'error' })
			return
		}

		try {
			const payload: FileUploadPayload = {
				...file,
				forceInstall,
			}
			await uploadFirmwareAsync({
				payload,
				technicalName: technicalName.trim(),
				version: version.trim(),
			})
		} catch (error) {
			console.error('Error uploading firmware:', error)
		}
	}

	return (
		<KeyboardAwareScrollView>
			<View className="gap-3">
				<Text className="mb-1 text-body-medium text-on-surface-variant">
					Upload a compiled firmware (.bin) for a hydrolink device. All devices
					matching the technical name will be notified to download and flash it.
				</Text>

				<View className="gap-2">
					<Button
						label={file ? file.name : 'Select firmware .bin file'}
						variant="secondary"
						modifier={['full', 'tall']}
						icon="file-upload-outline"
						onPress={pickFile}
					/>
				</View>

				<Picker
					label={t('areas.technicalName')}
					options={technicalNameOptions}
					selectedValue={technicalName}
					onValueChange={setTechnicalName}
					modifier={['outlined', 'full']}
				/>

				<Input
					label={t('areas.version')}
					value={version}
					keyboardType="decimal-pad"
					onChangeText={setVersion}
					autoCapitalize="none"
					labelBackground={colors.surface}
					placeholder="e.g. 2.1.0"
					placeholderTextColor={colors.outline}
				/>

				<Button
					label={t('areas.forceInstall')}
					variant="tertiary"
					modifier={['full']}
					icon={
						forceInstall ? (
							<MaterialCommunityIcons
								name="checkbox-marked"
								size={22}
								color={colors.primary}
							/>
						) : (
							<MaterialCommunityIcons
								name="checkbox-blank-outline"
								size={22}
								color={colors.outline}
							/>
						)
					}
					extraStyles={{ justifyContent: 'flex-start', paddingLeft: 0 }}
					onPress={() => setForceInstall((prev) => !prev)}
				/>

				<Text className="text-body-small text-outline">
					When enabled, devices will install the firmware even if the version is
					the same or lower than the currently installed version.
				</Text>

				<Button
					label={t('areas.uploadFirmware')}
					modifier={['full', 'tall']}
					icon="upload"
					loading={isUploadingFirmware}
					disabled={isUploadingFirmware || !file}
					onPress={handleUpload}
				/>
			</View>
		</KeyboardAwareScrollView>
	)
}

import { useState } from 'react'
import { Text, View } from 'react-native'

import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useMutation } from '@tanstack/react-query'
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
import { showToast } from '@/utils/toast'

export default function AdminBinUpload() {
	const { colors } = useMaterialTheme()
	const [file, setFile] = useState<FileUploadPayload | null>(null)
	const [version, setVersion] = useState('')
	const [forceInstall, setForceInstall] = useState(false)
	const skuOptions = [
		{
			label: 'HELTEC-ESP32S3-LORA-V4-16M-8R',
			value: 'HELTEC-ESP32S3-LORA-V4-16M-8R',
		},
	]
	const [sku, setSku] = useState<(typeof skuOptions)[number]['value']>(
		skuOptions[0].value,
	)

	const { mutateAsync: uploadFirmwareAsync, isPending: isUploadingFirmware } =
		useMutation({
			mutationKey: ['uploadFirmware'],
			mutationFn: ({
				payload,
				sku,
				version,
			}: {
				payload: FileUploadPayload
				sku: string
				version: string
			}) => firmwareUploadFn(payload, sku, version),
			onError: (error: AppError) => {
				showToast({
					title:
						error.code === 'UNKNOWN_ERROR'
							? t('ui.firmwareUploadFailed')
							: error.message,
					preset: 'error',
				})
			},
			onSuccess: () => {
				showToast({
					title: t('ui.firmwareUploadSuccess'),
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
				showToast({
					title: t('ui.firmwareSelectTitle'),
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
			showToast({
				title: t('ui.firmwarePickFailed'),
				preset: 'error',
			})
		}
	}

	const handleUpload = async () => {
		if (!file) {
			showToast({
				title: t('ui.firmwareSelectFirst'),
				preset: 'error',
			})
			return
		}
		if (!sku.trim()) {
			showToast({ title: t('ui.firmwareSkuRequired'), preset: 'error' })
			return
		}
		if (!version.trim()) {
			showToast({ title: t('ui.firmwareVersionRequired'), preset: 'error' })
			return
		}

		try {
			const payload: FileUploadPayload = {
				...file,
				forceInstall,
			}
			await uploadFirmwareAsync({
				payload,
				sku: sku.trim(),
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
					{t('ui.otaDescription')}
				</Text>

				<View className="gap-2">
					<Button
						label={file ? file.name : t('ui.firmwareSelectButton')}
						variant="secondary"
						modifier={['full', 'tall']}
						icon="file-upload-outline"
						onPress={pickFile}
					/>
				</View>

				<Picker
					label={t('areas.sku')}
					options={skuOptions}
					selectedValue={sku}
					onValueChange={setSku}
					modifier={['outlined', 'full']}
				/>

				<Input
					label={t('areas.version')}
					value={version}
					keyboardType="decimal-pad"
					onChangeText={setVersion}
					autoCapitalize="none"
					labelBackground={colors.surface}
					placeholder={t('ui.firmwareVersionPlaceholder')}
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
					{t('ui.otaForceInstallHint')}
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

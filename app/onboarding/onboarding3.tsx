import { Alert, Text, View } from 'react-native'

import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Directory } from 'expo-file-system'
import { useLocalSearchParams, useRouter } from 'expo-router'

import OnboardContainer from '@/components/onboard/OnboardContainer'
import OnboardTextWrapper from '@/components/onboard/OnboardTextWrapper'
import Button from '@/components/ui/Button'
import Subtitle from '@/components/ui/Subtitle'
import Title from '@/components/ui/Title'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { showToast, hideToasts } from '@/utils/toast'

export default function OnboardingStep3() {
	const { semantic } = useMaterialTheme()
	const router = useRouter()
	const { recoveryCodes } = useLocalSearchParams()
	const codes: string[] = recoveryCodes
		? JSON.parse(recoveryCodes as string)
		: []

	const handleConfirmation = () => {
		Alert.alert(
			'Have you saved your recovery codes?',
			'Please confirm that you have saved your recovery codes before proceeding.',
			[
				{
					text: 'Yes, I have saved them',
					onPress: () => {
						// Handle the case when the user confirms they have saved their recovery codes
						router.push('/onboarding/onboarding4')
					},
				},
				{
					text: "No, I haven't saved them",
					onPress: () => {
						// Handle the case when the user indicates they haven't saved their recovery codes
						console.log(
							"User indicated they haven't saved their recovery codes.",
						)
						hideToasts()
						showToast({
							title: 'You must save your recovery codes before proceeding.',
							preset: 'error',
						})
					},
				},
			],
		)
	}

	const downloadCodes = async () => {
		const codesString = codes.join('\n')

		try {
			// Prompt the user to select their desired directory location
			const selectedDir = await Directory.pickDirectoryAsync()

			// If user cancels the prompt picker dialog
			if (!selectedDir) {
				console.log('User cancelled directory selection')
				return
			}

			// Generate randomized filename
			const suffix = Math.random().toString(36).slice(2, 8)
			const filename = `recovery_codes_${suffix}.txt`

			// Create the file in the selected directory and write the recovery codes to it
			const file = selectedDir.createFile(filename, 'text/plain')
			file.write(codesString)

			// Alert the user it successfully saved
			showToast({
				title: 'Codes saved successfully!',
				preset: 'done',
			})

			console.log(`Recovery codes saved to: ${file.uri}`)
		} catch (error) {
			console.error('Error selecting directory or saving file:', error)
			showToast({
				title: 'Failed to save recovery codes.',
				preset: 'error',
			})
		}
	}

	return (
		<OnboardContainer>
			<View className="w-full flex-1 items-center justify-evenly gap-4 py-8">
				<OnboardTextWrapper>
					<Title text={t('onboarding.saveRecoveryCodesTitle')} />
					<Subtitle>
						These{' '}
						<Text
							className="font-medium text-on-background"
							style={{ fontVariant: ['small-caps'] }}
						>
							Recovery Codes
						</Text>{' '}
						will allow you to regain access to your account in case you forget
						your password. Please save them in a secure location.
					</Subtitle>
				</OnboardTextWrapper>
				<View
					className="w-full gap-3 rounded-md3-lg p-4"
					style={{ backgroundColor: semantic.surfaceRaised }}
				>
					{codes.map((code, idx) => {
						// Break into 4-char chunks
						const formatted = code.match(/.{1,4}/g)?.join(' ') ?? code
						return (
							<View
								key={idx}
								className="items-center rounded-md3-sm p-2"
								style={{ backgroundColor: semantic.surfaceSunken }}
							>
								<Text
									className="text-body-large"
									style={{
										fontFamily: 'monospace',
										letterSpacing: 2,
									}}
								>
									{formatted}
								</Text>
							</View>
						)
					})}
					<Button
						label={t('onboarding.downloadCodes')}
						onPress={downloadCodes}
						modifier={['full']}
						icon={
							<MaterialIcons
								name="download"
								size={22}
								color={semantic.buttonPrimaryText}
							/>
						}
					/>
				</View>

				<Button
					label={t('onboarding.continue')}
					variant="secondary"
					modifier={['tall', 'full']}
					iconPosition="right"
					onPress={handleConfirmation}
					icon={
						<MaterialIcons
							name="arrow-forward"
							size={22}
							color={semantic.buttonSecondaryText}
						/>
					}
				/>
			</View>
		</OnboardContainer>
	)
}

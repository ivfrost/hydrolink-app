import { View, StyleSheet } from 'react-native'

import { CameraView, useCameraPermissions } from 'expo-camera'
import { useLocalSearchParams, useRouter } from 'expo-router'

import QrCodeIllustration from '@/assets/images/onboarding/undraw_qr-code-scan_bewe.svg'
import OnboardContainer from '@/components/onboard/OnboardContainer'
import OnboardTextWrapper from '@/components/onboard/OnboardTextWrapper'
import Button from '@/components/ui/Button'
import Subtitle from '@/components/ui/Subtitle'
import Title from '@/components/ui/Title'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

export default function AreaQRScan() {
	const [permission, requestPermission] = useCameraPermissions()
	const router = useRouter()
	const { colors } = useMaterialTheme()
	const origin = useLocalSearchParams<{ from?: string }>().from

	// Get back to the origin screen with the scanned code as a query param.
	// The wizard's QR is a hydrolink:// deep link; extract the code from it so
	// scanning with the in-app camera also works.
	const handleScan = (raw: string) => {
		let code = raw.trim()
		const match = code.match(/[?&]scanned=([^&]+)/)
		if (code.startsWith('hydrolink://') && match) {
			code = decodeURIComponent(match[1])
		}
		router.dismissTo({
			pathname:
				origin === 'onboarding'
					? '/onboarding/onboarding4'
					: origin === 'schedules'
						? '/(tabs)/(schedules)'
						: '/(tabs)/areas',
			params: { scanned: code },
		})
	}

	if (!permission?.granted) {
		return (
			<OnboardContainer>
				<View className="items-center justify-center gap-5">
					<QrCodeIllustration height={240} color={colors.primary} />
					<OnboardTextWrapper>
						<Title text={t('areas.cameraAccessNeeded')} />
						<Subtitle text={t('areas.cameraScanHint')} />
					</OnboardTextWrapper>
				</View>
				<Button
					label={t('areas.allowCameraAccess')}
					onPress={requestPermission}
				/>
			</OnboardContainer>
		)
	}
	return (
		<CameraView
			style={StyleSheet.absoluteFill}
			facing="back"
			barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
			onBarcodeScanned={({ data }) => {
				handleScan(data)
			}}
		/>
	)
}

import { View } from 'react-native'

import { MaterialIcons } from '@expo/vector-icons'

import { useNetwork } from '@/context/NetworkContext'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'

export default function ConnectivityStatus() {
	const { isNetworkConnected, isInternetReachable } = useNetwork()
	const { semantic } = useMaterialTheme()

	if (isNetworkConnected && isInternetReachable) {
		return null
	}

	return (
		<View
			className="px-2"
			accessibilityLabel={t('areas.offlineTitle')}
			accessibilityRole="image"
		>
			<MaterialIcons name="wifi-off" size={20} color={semantic.warning} />
		</View>
	)
}

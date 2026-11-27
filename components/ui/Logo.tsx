import { View } from 'react-native'

import WaterLinkSvg from '@/assets/images/water-link.svg'
import { useMaterialTheme } from '@/hooks/useMaterialTheme'

/** The same water drop the setup wizard shows on its first screen. */
export default function Logo() {
	const { colors } = useMaterialTheme()

	return (
		<View
			className="mb-3 items-center justify-center rounded-md3-lg"
			style={{
				backgroundColor: colors.primaryContainer,
				width: 68,
				height: 68,
			}}
		>
			<WaterLinkSvg width={36} height={36} color={colors.primary} />
		</View>
	)
}

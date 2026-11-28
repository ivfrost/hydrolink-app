import { Text, View } from 'react-native'

import type { ToastConfig } from 'react-native-toast-message'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'

function AppToast({ text, message }: { text?: string; message?: string }) {
	const { colors } = useMaterialTheme()

	return (
		<View
			className="mx-4 rounded-md3-xs px-4 py-3"
			style={{
				backgroundColor: colors.inverseSurface,
				shadowColor: '#000',
				shadowOffset: { width: 0, height: 4 },
				shadowOpacity: 0.24,
				shadowRadius: 12,
				elevation: 8,
			}}
		>
			<Text
				className="text-body-medium"
				style={{ color: colors.inverseOnSurface }}
			>
				{text}
			</Text>
			{message ? (
				<Text
					className="mt-1 text-body-small"
					style={{ color: colors.inverseOnSurface }}
				>
					{message}
				</Text>
			) : null}
		</View>
	)
}

export const toastConfig: ToastConfig = {
	success: ({ text1, text2 }) => <AppToast text={text1} message={text2} />,
	error: ({ text1, text2 }) => <AppToast text={text1} message={text2} />,
}

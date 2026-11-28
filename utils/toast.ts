import Toast from 'react-native-toast-message'

/** Transient message, styled by `components/ui/AppToast.tsx`. */
export function showToast({
	title,
	message,
	preset,
	duration = 3000,
}: {
	title: string
	message?: string
	preset?: 'done' | 'error' | 'none'
	duration?: number
}) {
	Toast.show({
		type: preset === 'error' ? 'error' : 'success',
		text1: title,
		text2: message,
		visibilityTime: duration,
	})
}

export function hideToasts() {
	Toast.hide()
}

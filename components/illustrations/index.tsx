import { useColorScheme } from 'react-native'
import type { SvgProps } from 'react-native-svg'

import CurrentLocationDark from '@/assets/images/onboarding/dark/undraw_current-location_c8qn.svg'
import LoginDark from '@/assets/images/onboarding/dark/undraw_login_weas.svg'
import QrCodeDark from '@/assets/images/onboarding/dark/undraw_qr-code-scan_bewe.svg'
import WebDevicesDark from '@/assets/images/onboarding/dark/undraw_web-devices_i15y.svg'
import CurrentLocationLight from '@/assets/images/onboarding/undraw_current-location_c8qn.svg'
import LoginLight from '@/assets/images/onboarding/undraw_login_weas.svg'
import QrCodeLight from '@/assets/images/onboarding/undraw_qr-code-scan_bewe.svg'
import WebDevicesLight from '@/assets/images/onboarding/undraw_web-devices_i15y.svg'
import ChangePasswordDark from '@/assets/images/profile/dark/undraw_enter-password_1kl4.svg'
import ChangeEmailDark from '@/assets/images/profile/dark/undraw_message-sent_iyz6.svg'
import ChangePasswordLight from '@/assets/images/profile/undraw_enter-password_1kl4.svg'
import ChangeEmailLight from '@/assets/images/profile/undraw_message-sent_iyz6.svg'

export function CurrentLocationIllustration(props: SvgProps) {
	const dark = useColorScheme() === 'dark'
	return dark ? (
		<CurrentLocationDark {...props} />
	) : (
		<CurrentLocationLight {...props} />
	)
}

export function LoginIllustration(props: SvgProps) {
	const dark = useColorScheme() === 'dark'
	return dark ? <LoginDark {...props} /> : <LoginLight {...props} />
}

export function QrCodeIllustration(props: SvgProps) {
	const dark = useColorScheme() === 'dark'
	return dark ? <QrCodeDark {...props} /> : <QrCodeLight {...props} />
}

export function WebDevicesIllustration(props: SvgProps) {
	const dark = useColorScheme() === 'dark'
	return dark ? <WebDevicesDark {...props} /> : <WebDevicesLight {...props} />
}

export function ChangeEmailIllustration(props: SvgProps) {
	const dark = useColorScheme() === 'dark'
	return dark ? <ChangeEmailDark {...props} /> : <ChangeEmailLight {...props} />
}

export function ChangePasswordIllustration(props: SvgProps) {
	const dark = useColorScheme() === 'dark'
	return dark ? (
		<ChangePasswordDark {...props} />
	) : (
		<ChangePasswordLight {...props} />
	)
}

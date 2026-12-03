import { Platform } from 'react-native'

import * as Burnt from 'burnt'
import * as Notifications from 'expo-notifications'

import { normalizeMqttPayload, parseMqttJson } from '@/utils/mqttPayload'

// Ensure notifications show as a heads-up banner while the app is foregrounded
Notifications.setNotificationHandler({
	handleNotification: async () => ({
		shouldShowBanner: true,
		shouldShowList: true,
		shouldPlaySound: false,
		shouldSetBadge: false,
	}),
})

const OTA_CHANNEL_ID = 'ota-updates'

/** Topic suffix the backend publishes OTA announcements on. */
const OTA_ANNOUNCE_SUFFIX = '/announce'

/**
 * Android 8.0+ requires a notification channel before any local notification
 * can be shown. Without this, scheduleNotificationAsync silently no-ops.
 */
async function ensureOtaChannel() {
	if (Platform.OS !== 'android') return
	const existing =
		await Notifications.getNotificationChannelAsync(OTA_CHANNEL_ID)
	if (existing) return
	await Notifications.setNotificationChannelAsync(OTA_CHANNEL_ID, {
		name: 'Firmware updates',
		importance: Notifications.AndroidImportance.HIGH,
		sound: null,
		vibrationPattern: null,
		lightColor: '#1b2a3b',
	})
}

/** Callback invoked when the user taps an OTA notification. */
let otaNotificationTapHandler: ((deviceKey: string) => void) | null = null

// Dedupe: retained announces are redelivered on every subscribe.
let lastNotified: string | null = null

export function setOtaNotificationTapHandler(
	handler: (deviceKey: string) => void,
) {
	otaNotificationTapHandler = handler
}

Notifications.addNotificationResponseReceivedListener((response) => {
	const data = response.notification.request.content.data as {
		deviceKey?: string
	}
	if (!data?.deviceKey) return
	if (!otaNotificationTapHandler) {
		console.warn('OTA notification tapped but no tap handler is registered yet')
		return
	}
	otaNotificationTapHandler(data.deviceKey)
})

/** Ensure the app has permission to display local notifications. */
export async function requestNotificationPermission(): Promise<boolean> {
	if (Platform.OS === 'web') return false
	const { status } = await Notifications.getPermissionsAsync()
	if (status === 'granted') return true
	const { status: requested } = await Notifications.requestPermissionsAsync()
	return requested === 'granted'
}

export type OtaUpdateInfo = {
	topic: string
	rawMessage: string
	/** Short label identifying the device, e.g. HYDRO-9E9488 */
	deviceKey: string
}

type OtaAnnouncement = {
	action?: string
	state?: string
	version?: string
	sha256?: string
}

/**
 * Show a notification for an OTA announce with state "available". The tap
 * opens the firmware screen, where the owner installs it.
 */
export async function notifyOtaUpdateIfAvailable(
	info: OtaUpdateInfo,
): Promise<void> {
	const { topic, rawMessage: incomingMessage, deviceKey } = info

	if (!topic.endsWith(OTA_ANNOUNCE_SUFFIX)) return
	const rawMessage = normalizeMqttPayload(incomingMessage)

	let announcement: Partial<OtaAnnouncement>
	try {
		announcement = parseMqttJson<Partial<OtaAnnouncement>>(rawMessage)
	} catch {
		console.warn('[OTA] announce payload is not valid JSON:', rawMessage)
		return
	}

	if (
		!['OTAUpdate', 'OtaUpdate'].includes(announcement.action ?? '') ||
		announcement.state !== 'available'
	) {
		return
	}

	const dedupe = `${deviceKey}:${announcement.sha256 ?? announcement.version ?? ''}`
	if (dedupe === lastNotified) return
	lastNotified = dedupe

	const granted = await requestNotificationPermission()
	if (!granted) {
		console.warn(
			'[OTA] notification permission not granted; cannot show notification.',
		)
		Burnt.toast({
			title: 'Firmware update available',
			message:
				'Enable notifications for Hydrolink in system settings to receive firmware update alerts.',
			preset: 'error',
		})
		return
	}

	await ensureOtaChannel()

	const versionLabel = announcement.version ?? 'new'
	try {
		await Notifications.scheduleNotificationAsync({
			content: {
				title: 'Firmware update available',
				body: `${deviceKey} has firmware v${versionLabel} available. Tap to review.`,
				data: { deviceKey },
				sound: false,
			},
			trigger: { channelId: OTA_CHANNEL_ID },
		})
	} catch (error) {
		console.error('[OTA] failed to schedule notification:', error)
	}
}

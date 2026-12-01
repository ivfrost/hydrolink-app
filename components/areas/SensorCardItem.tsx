import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { Sensor } from '@/types/sensor'
import { formatRelativeFromEpochStr } from '@/utils/formatRelativeTime'

import CardItem from '../ui/CardItem'

// A node reports every few minutes. Three missed readings mark it offline.
const STALE_AFTER_MS = 15 * 60 * 1000
// Keep the relative label and the offline check current while visible.
const REFRESH_MS = 30_000

export default function SensorCardItem({ sensor }: { sensor: Sensor }) {
	const { semantic } = useMaterialTheme()
	const [now, setNow] = useState(0)

	useEffect(() => {
		const initial = setTimeout(() => setNow(Date.now()), 0)
		const id = setInterval(() => setNow(Date.now()), REFRESH_MS)
		return () => {
			clearTimeout(initial)
			clearInterval(id)
		}
	}, [])

	const hasReading = sensor.lastReadingAt != null
	const reference = now || Date.now()
	const online =
		hasReading &&
		reference - new Date(sensor.lastReadingAt as string).getTime() <
			STALE_AFTER_MS
	const label =
		sensor.name?.trim() ||
		t('stations.sensorFallback').replace(
			'{value}',
			sensor.nodeId.toString(16).toUpperCase().padStart(4, '0'),
		)
	const pct =
		sensor.moisturePct != null && sensor.moisturePct <= 100
			? `${sensor.moisturePct} %`
			: '—'
	const battery =
		sensor.batteryMv != null ? `${(sensor.batteryMv / 1000).toFixed(2)} V` : ''
	const lastSeen = hasReading
		? formatRelativeFromEpochStr(sensor.lastReadingAt as string)
		: t('stations.noReadings')
	const simulated = ((sensor.flags ?? 0) & 0x08) !== 0
	const low = sensor.moisturePct != null && sensor.moisturePct < 30

	return (
		<CardItem
			icon="water-percent"
			title={label}
			titleFontWeight="600"
			verticalPadding={16}
			disabled={!online}
			statusColor={online ? semantic.online : semantic.offline}
			statusBg={online ? semantic.onlineBg : semantic.offlineBg}
			subtitle={[
				online ? null : t('status.offline'),
				battery,
				lastSeen,
				simulated ? t('stations.simulated') : null,
			]
				.filter(Boolean)
				.join(' · ')}
			rightElement={
				<View style={{ alignItems: 'flex-end' }}>
					<Text
						className="text-title-medium"
						style={{
							color: !online
								? semantic.textMuted
								: low
									? semantic.fault
									: semantic.textPrimary,
						}}
					>
						{pct}
					</Text>
					<Text className="text-label-small text-outline">
						{t('stations.moisture')}
					</Text>
				</View>
			}
		/>
	)
}

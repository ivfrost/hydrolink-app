import { useCallback, useMemo, useRef, useState } from 'react'
import {
	ScrollView as RNScrollView,
	Text,
	TouchableOpacity,
	View,
} from 'react-native'

import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'

import { useMaterialTheme } from '@/hooks/useMaterialTheme'
import { t } from '@/i18n'
import { profileQueryFn } from '@/queries/profile'
import { useLogStore } from '@/stores/logStore'

const LEVELS = ['debug', 'info', 'warning', 'error', 'critical'] as const
type LogLevel = (typeof LEVELS)[number]

const LEVEL_LABELS: Record<LogLevel, string> = {
	debug: 'DEBUG',
	info: 'INFO',
	warning: 'WARN',
	error: 'ERROR',
	critical: 'CRIT',
}

type FilterOption = 'all' | LogLevel

function getLogLevel(payload: string): LogLevel | undefined {
	const match = payload.match(/\[(DEBUG|INFO|WARNING|ERROR|CRITICAL)\]/)
	return match?.[1]?.toLowerCase() as LogLevel | undefined
}

function levelIndex(level: LogLevel | undefined): number {
	return level ? LEVELS.indexOf(level) : 0
}

export default function AreaLogs() {
	const { semantic } = useMaterialTheme()
	const terminal = semantic.terminal
	const { key } = useLocalSearchParams() as { key: string }
	const { data: profile } = useQuery({
		queryKey: ['profile'],
		queryFn: profileQueryFn,
	})
	const isAdmin = Boolean(profile?.roles.includes('ADMIN'))
	const logs = useLogStore((state) => state.getLogs(key))
	const [filter, setFilter] = useState<FilterOption>('all')
	const scrollRef = useRef<RNScrollView>(null)
	const isAtBottomRef = useRef(true)

	const visibleLogs = useMemo(() => {
		if (filter === 'all') return logs
		const minIdx = LEVELS.indexOf(filter)
		return logs.filter((log) => levelIndex(getLogLevel(log.payload)) >= minIdx)
	}, [logs, filter])

	const handleScroll: React.ComponentProps<typeof RNScrollView>['onScroll'] =
		useCallback((event) => {
			const { contentOffset, contentSize, layoutMeasurement } =
				event.nativeEvent
			isAtBottomRef.current =
				contentSize.height - contentOffset.y - layoutMeasurement.height < 20
		}, [])

	const handleContentSizeChange = useCallback(() => {
		if (isAtBottomRef.current) {
			requestAnimationFrame(() => {
				scrollRef.current?.scrollToEnd({ animated: false })
			})
		}
	}, [])

	// Hidden from the menu for non-admins; this also blocks a deep link.
	if (profile === undefined) return null
	if (!isAdmin) {
		return (
			<View className="flex-1 items-center justify-center p-6">
				<Text
					className="text-body-medium"
					style={{ color: semantic.textMuted }}
				>
					{t('firmware.adminOnly')}
				</Text>
			</View>
		)
	}

	return (
		<View className="flex-1" style={{ backgroundColor: terminal.bg }}>
			{/* Level filter chips */}
			<View
				className="flex-row gap-1 px-2 py-1"
				style={{ backgroundColor: terminal.bg }}
			>
				{(['all', ...LEVELS] as FilterOption[]).map((option) => {
					const selected = filter === option
					const colorKey: keyof typeof terminal =
						option === 'all' ? 'text' : option
					const color = terminal[colorKey]
					const label = option === 'all' ? 'ALL' : LEVEL_LABELS[option]

					return (
						<TouchableOpacity
							key={option}
							onPress={() => setFilter(option)}
							className="rounded-md3-full border px-2 py-1"
							style={{
								backgroundColor: selected ? color : 'transparent',
								borderColor: color,
							}}
						>
							<Text
								className="text-body-small"
								style={{
									fontFamily: 'monospace',
									lineHeight: 14.4,
									color: selected ? terminal.bg : color,
								}}
							>
								{label}
							</Text>
						</TouchableOpacity>
					)
				})}
			</View>

			{/* Log terminal */}
			<RNScrollView
				ref={scrollRef}
				onScroll={handleScroll}
				onContentSizeChange={handleContentSizeChange}
				scrollEventThrottle={16}
				contentContainerStyle={{
					paddingHorizontal: 12,
					paddingTop: 4,
					paddingBottom: 32,
					gap: 4,
				}}
			>
				{visibleLogs.length === 0 ? (
					<Text
						className="text-body-small"
						style={{
							fontFamily: 'monospace',
							color: terminal.muted,
						}}
					>
						{logs.length === 0 ? t('ui.logsWaiting') : t('ui.logsNoMatch')}
					</Text>
				) : (
					visibleLogs.map((log) => {
						const level = getLogLevel(log.payload)
						return (
							<Text
								key={log.id}
								className="text-body-small"
								style={{
									fontFamily: 'monospace',
									color: level ? terminal[level] : terminal.text,
									lineHeight: 18,
								}}
							>
								{log.payload}
							</Text>
						)
					})
				)}
			</RNScrollView>
		</View>
	)
}

/**
 * Base URL of a controller. On the setup access point the phone uses
 * 192.168.4.1. On the home network the device answers at its own mDNS name,
 * the lowercased device key, so several controllers can share the LAN.
 */
export function deviceBaseUrl(
	deviceKey: string,
	ipAddress: string | null | undefined,
): string {
	return ipAddress?.startsWith('192.168.4.')
		? 'http://192.168.4.1'
		: `http://${deviceKey.toLowerCase()}.local`
}

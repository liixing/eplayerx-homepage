const defaultPool = [
	"104.21.43.36",
	"104.21.92.69",
	"172.67.187.163",
	"104.21.71.249",
	"104.21.16.1",
];

// Snapshot of https://api.cloudflare.com/client/v4/ips. Keep provider policy
// here so adding or removing addresses never requires a new app build.
const edgeNetworks = [
	"173.245.48.0/20",
	"103.21.244.0/22",
	"103.22.200.0/22",
	"103.31.4.0/22",
	"141.101.64.0/18",
	"108.162.192.0/18",
	"190.93.240.0/20",
	"188.114.96.0/20",
	"197.234.240.0/22",
	"198.41.128.0/17",
	"162.158.0.0/15",
	"104.16.0.0/13",
	"104.24.0.0/14",
	"172.64.0.0/13",
	"131.0.72.0/22",
].map((cidr) => {
	const [base, bits] = cidr.split("/");
	const shift = 32 - Number(bits);
	const address = ipv4Number(base);
	if (address === undefined) throw new Error("Invalid edge network");
	return { prefix: address >>> shift, shift };
});

function ipv4Number(value: string): number | undefined {
	const octets = value.split(".");
	if (octets.length !== 4) return;
	let result = 0;
	for (const part of octets) {
		const byte = Number(part);
		if (
			!Number.isInteger(byte) ||
			byte < 0 ||
			byte > 255 ||
			String(byte) !== part
		)
			return;
		result = result * 256 + byte;
	}
	return result;
}

function isEdgeIP(value: string): boolean {
	const address = ipv4Number(value);
	return (
		address !== undefined &&
		edgeNetworks.some(({ prefix, shift }) => address >>> shift === prefix)
	);
}

export function mainlandRoutes(value: unknown) {
	if (typeof value !== "string" || !value.trim()) {
		return { version: 1, routes: [...defaultPool] };
	}
	const routes = [...new Set(value.split(",").map((s) => s.trim()))];
	// "mainland" is the DNS-only switch. Invalid overrides also fail closed.
	return {
		version: 1,
		routes: routes.length <= 10 && routes.every(isEdgeIP) ? routes : [],
	};
}

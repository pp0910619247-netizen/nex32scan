/**
 * Public project links shown in the explorer.
 *
 * The whitepaper is hosted on GitHub Pages (reliable, no gateway issues).
 * The legacy IPFS-hosted project info site (CID: bafybeig4jfrdnyyey5lfmbqxvgacazdjidnxmzmndh6nwvc65gojdteaju)
 * is kept for reference but gateways are unreliable.
 */
export const INFO_SITE_CID = 'bafybeig4jfrdnyyey5lfmbqxvgacazdjidnxmzmndh6nwvc65gojdteaju';

/** Public URL for project info — uses the whitepaper site which is reliably hosted on GitHub Pages. */
export const INFO_SITE_URL = 'https://pp0910619247-netizen.github.io/nexus-whitepaper/';

/** Legacy IPFS gateway URL (kept for reference; gateways often time out or return 403). */
export const INFO_SITE_URL_IPFS = `https://ipfs.filebase.io/ipfs/${INFO_SITE_CID}/`;

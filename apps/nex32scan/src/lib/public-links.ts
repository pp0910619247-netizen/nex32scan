/**
 * Public project links shown in the explorer.
 *
 * The info site is a static folder pinned on IPFS; its CID is the one recorded
 * in `apps/sovereign-flutter/lib/nexus_links.dart` and in the site README.
 * Update both places together when the info site changes.
 */
export const INFO_SITE_CID = 'bafybeig4jfrdnyyey5lfmbqxvgacazdjidnxmzmndh6nwvc65gojdteaju';

/** Public gateway URL used for the IPFS-hosted project info site. */
export const INFO_SITE_URL = `https://ipfs.filebase.io/ipfs/${INFO_SITE_CID}/`;

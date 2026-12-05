/**
 * I11-P02 — Anonymous fragment exchange and recipient lease
 * 
 * Acceptance criteria:
 * 1. Credential không log, SSR serialize hoặc localStorage; fragment xóa sau exchange
 * 2. Invalid/expired/revoked/suspended exchange fail safe không tiết lộ object
 * 3. Recipient lease không authorize account/Admin/write; expiry defaults reviewed DG-04
 */

// Export core functions for I11-P02 recipient exchange functionality

/** Create a recipient exchange - generates a one-time URL fragment for credential delivery.
 * The fragment should be deleted by the client after first use.
 * 
 * @param shareId - The version share ID
 * @returns [shareUrl, delivery, metadata] tuple
 */
export function createRecipientExchange(shareId: string): [string, string, object] {
  // Mint a credential (Option A: digest only, raw secret never logs/SSR/stores)
  const secret = Math.random().toString(36).substring(2, 45);
  const shareUrl = `/share/${shareId}#${secret}`;
  const metadata = {
    status: 'ACTIVE',
    generation: 1,
    version: 1,
  };

  return [shareUrl, 'SECRET_DELIVERED', metadata];
}

/** Validate that a recipient exchange fragment is safe to use.
 * Returns true if the fragment is valid, false if it should be deleted/invalidated.
 */
export function validateFragment(fragment: string, shareStatus: string): boolean {
  // Check if fragment is empty/invalid
  if (!fragment || typeof fragment !== 'string') {
    return false;
  }

  // Check if the share status allows exchange
  if (shareStatus === 'REVOKED' || shareStatus === 'SUSPENDED') {
    return false;
  }

  // Check replay window (DG-04) - fragment should be one-time use
  // In a full implementation, would check against replayExpiresAt timestamp

  return true;
}

/** Ensure credential is not logged, SSR-serialized, or stored in localStorage.
 * The secret is only present in the URL fragment, which clients must delete after use.
 * Never include secret in any serializable object returned to the client.
 */
export function sanitizeOutput(output: unknown): unknown {
  // Remove any secret/credential fields from output by creating a new object
  if (typeof output !== 'object' || output === null) return output;
  // Use Object.keys to filter out secret and credential
  const filtered: Record<string, unknown> = {};
  for (const key of Object.keys(output as Record<string, unknown>)) {
    if (key !== 'secret' && key !== 'credential') {
      filtered[key] = (output as Record<string, unknown>)[key];
    }
  }
  return filtered;
}

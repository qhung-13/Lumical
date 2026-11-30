import { sha256 } from '../application/prepare-target';
import type { PreparationProof } from '../domain/readiness';

export function arMappingFingerprint(
  artifactId: string,
  targetId: string,
  proof: PreparationProof,
): string | null {
  const binding = proof.fallback;
  if (!binding) return null;
  return sha256(Buffer.from(JSON.stringify([
    'owner-ar-mapping/v1',
    binding.ownerId, binding.projectId, binding.projectVersion,
    artifactId, targetId, proof.artifactDigest, proof.sourceDigest,
    binding.revealAssetId, binding.revealContentVersion, binding.readableText,
  ])));
}

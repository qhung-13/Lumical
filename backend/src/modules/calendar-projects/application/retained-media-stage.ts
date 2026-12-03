import type { VerifiedRetainedMedia } from '../domain/finalization-capture';

/**
 * CR-S04 port: the trusted server-side stage that resolves durable, verified
 * facts for every asset a capture will pin.
 *
 * CR-S01/CR-S02 require immutable, independently retrievable bytes. The
 * evidence carries an exact storage key, generation and SHA-256 that must not
 * be client input. The stage runs as a preflight *outside* any database
 * transaction so provider I/O never sits under the capture locks; the capture
 * transaction rechecks every claim against the locked rows and fails closed on
 * any mismatch.
 *
 * While no immutable retention strategy is approved (CR-S02 activation gate),
 * the production binding fails closed and the public Finalization writer stays
 * disabled. Tests override this port with a synthetic stage.
 */
export abstract class RetainedMediaStage {
  abstract resolve(
    ownerId: string,
    projectId: string,
  ): Promise<readonly VerifiedRetainedMedia[]>;
}

import { Injectable } from '@nestjs/common';
import { unavailable } from '../../identity/domain/identity';
import { RetainedMediaStage } from '../application/retained-media-stage';

/**
 * The production stage is intentionally fail-closed: CR-S02 recorded the
 * BLOCKER FOR ACTIVATION that no approved immutable store or verified-copy
 * strategy exists yet (LEAD + I06 own that decision). Until it lands, a fresh
 * capture must not commit pins it cannot independently re-read, so this
 * binding answers `503 PROVIDER_UNAVAILABLE` with a safe same-key retry path
 * and never produces evidence. Authorized replay inside `CreateFinalization`
 * does not consult the stage, so a receipt bound before activation stays
 * replayable.
 */
@Injectable()
export class GatedRetainedMediaStage extends RetainedMediaStage {
  async resolve(): Promise<never> {
    throw unavailable();
  }
}

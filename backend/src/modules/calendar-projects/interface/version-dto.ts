import { ApiProperty } from '@nestjs/swagger';

/**
 * Public, scrubbed projections of the retained ShareableCalendarVersion graph
 * (CR-S01 proposal §Proposed owner API, served by CR-S04). Only fields named by
 * the approved contract cross this boundary: no storage keys, digests, capture
 * transaction, provider URL, raw claims or grant state. `contentPath` and
 * `artifactPath` are the owner-scoped byte routes below, never delivery URLs.
 */
export class VersionReceiptDto {
  @ApiProperty({ type: String, format: 'uuid', description: 'The durable Version identity.' })
  versionId: string;

  @ApiProperty({ type: String, format: 'uuid' })
  projectId: string;

  @ApiProperty({ type: 'integer', minimum: 1 })
  versionNumber: number;

  @ApiProperty({ type: 'integer', minimum: 1, description: 'Project revision the retained snapshot was captured from.' })
  sourceProjectRevision: number;

  @ApiProperty({ type: 'integer', minimum: 1, description: 'Reviewed Project revision bound to this capture.' })
  reviewedProjectVersion: number;

  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt: string;
}

export class VersionListMetaDto {
  @ApiProperty({ type: String, nullable: true, description: 'Opaque cursor for the next page; null on the last page.' })
  nextCursor: string | null;

  @ApiProperty({ description: 'True when more rows exist beyond this page.' })
  hasMore: boolean;
}

export class VersionListResponseDto {
  @ApiProperty({ type: [VersionReceiptDto] }) data: VersionReceiptDto[];
  @ApiProperty({ type: VersionListMetaDto }) meta: VersionListMetaDto;
}

export class FinalizationReviewDto {
  @ApiProperty({ type: 'integer', minimum: 1, description: 'The reviewed Project revision; must equal If-Match and the current revision.' })
  reviewedProjectVersion: number;
}

export class FinalizationResponseDto {
  @ApiProperty({ type: VersionReceiptDto }) data: VersionReceiptDto;
}

export class VersionTemplateDto {
  @ApiProperty({ type: String, format: 'uuid' })
  revisionId: string;

  @ApiProperty({ type: 'integer', minimum: 1 })
  revisionNumber: number;

  @ApiProperty({
    type: 'object',
    properties: { vi: { type: 'string' }, en: { type: 'string' } },
    required: ['vi', 'en'],
  })
  name: { vi: string; en: string };

  @ApiProperty({ description: 'Captured bounded layout projection.' })
  layout: Record<string, unknown>;

  @ApiProperty({ description: 'Captured bounded style projection.' })
  style: Record<string, unknown>;

  @ApiProperty({ type: String })
  presetId: string;
}

export class VersionMonthImageDto {
  @ApiProperty({ type: String, format: 'uuid', description: 'Retained media reference serving this slot.' })
  referenceId: string;

  @ApiProperty({ type: 'integer', minimum: 0, maximum: 3, description: 'Zero-based slot within the Month, matching the stored position 0..3.' })
  position: number;

  @ApiProperty({ description: 'Captured crop projection; null when uncropped.', nullable: true })
  crop: Record<string, unknown> | null;

  @ApiProperty({ type: String, nullable: true, description: 'Owner-authored accessible description.' })
  altText: string | null;

  @ApiProperty({ type: String, description: 'Owner-scoped byte route for this reference; never a provider URL.' })
  contentPath: string;
}

export class VersionMonthDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 12 })
  monthNumber: number;

  @ApiProperty({ type: String, nullable: true, description: 'At most 300 grapheme clusters.' })
  caption: string | null;

  @ApiProperty({ type: [VersionMonthImageDto], maxItems: 4 })
  images: VersionMonthImageDto[];
}

export class VersionSpecialDateDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: 'string', format: 'date', description: 'Captured calendar date.' })
  date: string;

  @ApiProperty({ type: String, maxLength: 80 })
  title: string;

  @ApiProperty({ type: String, nullable: true, maxLength: 300 })
  note: string | null;
}

export class VersionARTargetDto {
  @ApiProperty({ type: String, format: 'uuid' })
  targetId: string;

  @ApiProperty({ type: String, description: 'Owner-scoped retained artifact route; never a provider URL.' })
  artifactPath: string;
}

export class VersionARRevealDto {
  @ApiProperty({ type: String, format: 'uuid' })
  referenceId: string;

  @ApiProperty({ type: String, enum: ['IMAGE', 'VIDEO', 'AUDIO'], description: 'Category of the retained reveal reference.' })
  mediaCategory: string;

  @ApiProperty({ type: String, description: 'Owner-scoped byte route for the reveal reference.' })
  contentPath: string;

  @ApiProperty({ type: String })
  readableText: string;
}

export class VersionARDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 12 })
  monthNumber: number;

  @ApiProperty({ type: VersionARTargetDto })
  target: VersionARTargetDto;

  @ApiProperty({ type: VersionARRevealDto })
  reveal: VersionARRevealDto;
}

export class VersionDetailDto extends VersionReceiptDto {
  @ApiProperty({ type: 'integer', minimum: 1, description: 'Schema version of the retained snapshot.' })
  snapshotFormatVersion: number;

  @ApiProperty({ type: String, maxLength: 80 })
  title: string;

  @ApiProperty({ type: 'integer', minimum: 1970, maximum: 2200 })
  year: number;

  @ApiProperty({ type: String, maxLength: 80 })
  recipientName: string;

  @ApiProperty({ type: VersionTemplateDto })
  template: VersionTemplateDto;

  @ApiProperty({ type: [VersionMonthDto], minItems: 12, maxItems: 12, description: 'Exactly twelve Months ordered 1..12.' })
  months: VersionMonthDto[];

  @ApiProperty({ type: [VersionSpecialDateDto], description: 'Sorted by date then id; possibly empty.' })
  specialDates: VersionSpecialDateDto[];

  @ApiProperty({ type: VersionARDto })
  ar: VersionARDto;
}

export class VersionDetailResponseDto {
  @ApiProperty({ type: VersionDetailDto }) data: VersionDetailDto;
}

/**
 * I11-P01 share DTOs. The projection is scrubbed exactly like the version
 * reads: a grant is described by state and counters only — never the raw
 * secret, never its one-way digest (API contract §16 ShareMetadata).
 */
export class ShareMetadataDto {
  @ApiProperty({ enum: ['ACTIVE', 'REVOKED', 'SUSPENDED'] })
  status: 'ACTIVE' | 'REVOKED' | 'SUSPENDED';

  @ApiProperty({ type: 'integer', minimum: 1, description: 'Credential generation; every rotate or restore advances it and kills the previous secret.' })
  generation: number;

  @ApiProperty({ type: 'integer', minimum: 1, description: 'Row version carried as the ETag and required back as If-Match.' })
  version: number;

  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt: string;

  @ApiProperty({ type: 'string', format: 'date-time', required: false })
  revokedAt?: string;

  @ApiProperty({ type: 'string', format: 'date-time', required: false, description: 'Set by an audited account-enable restore; that restore never redelivers a secret — rotate to issue a fresh link.' })
  restoredAt?: string;
}

export class ShareMutationDto {
  @ApiProperty({ type: ShareMetadataDto })
  metadata: ShareMetadataDto;

  @ApiProperty({ enum: ['SECRET_DELIVERED', 'SECRET_EXPIRED'], description: 'SECRET_EXPIRED replays the same metadata after the 24-hour encrypted window without ever rotating a credential.' })
  delivery: 'SECRET_DELIVERED' | 'SECRET_EXPIRED';

  @ApiProperty({ type: String, nullable: true, description: 'Link carrying the raw secret in the URL fragment; null once the replay window closed.' })
  shareUrl: string | null;
}

export class ShareMetadataResponseDto {
  @ApiProperty({ type: ShareMetadataDto }) data: ShareMetadataDto;
}

export class ShareMutationResponseDto {
  @ApiProperty({ type: ShareMutationDto }) data: ShareMutationDto;
}

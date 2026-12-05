import { OwnerARContent } from './application/owner-ar-content';
import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../platform/database/database.module';
import { IdentityModule } from '../identity/identity.module';
import { MediaModule } from '../media/media.module';
import { TemplatesModule } from '../templates/templates.module';
import {
  CALENDAR_TIME_ZONE,
  CreateProject,
} from './application/create-project';
import { ProjectCreationRepository } from './application/project-creation-repository';
import { ProjectOwnerService } from './application/project-owner';
import { ProjectRepository } from './application/project-repository';
import { PrismaProjectCreation } from './infrastructure/prisma-project-creation';
import { PrismaProjectRepository } from './infrastructure/prisma-project';
import { ProjectController } from './interface/project.controller';
import { ReadinessRepository } from './application/readiness-repository';
import { PrismaReadinessRepository } from './infrastructure/prisma-readiness';
import { PreparationJobs, PrepareTarget } from './application/prepare-target';
import { TargetCompiler } from './application/target-compiler';
import { MindARTargetCompiler } from './infrastructure/mindar-compiler';
import { PrismaPreparationJobs } from './infrastructure/prisma-preparation-jobs';

import { CreateFinalization } from './application/create-finalization';
import { FinalizationRepository } from './application/finalization-repository';
import { PrismaFinalizationCapture } from './infrastructure/prisma-finalization-capture';
import { OwnerVersions } from './application/owner-versions';
import { RetainedMediaStage } from './application/retained-media-stage';
import { VersionRepository } from './application/version-repository';
import { GatedRetainedMediaStage } from './infrastructure/gated-retained-media-stage';
import { PrismaVersionRepository } from './infrastructure/prisma-version-repository';
import { OwnerVersionShares } from './application/version-shares';
import { VersionGrantService } from './application/version-grant';
import { VersionShareRepository } from './application/version-share-repository';
import { PrismaVersionShare } from './infrastructure/prisma-version-share';

@Module({
  imports: [DatabaseModule, IdentityModule, TemplatesModule, MediaModule],
  controllers: [ProjectController],
  providers: [
    CreateProject,
    CreateFinalization,
    { provide: FinalizationRepository, useClass: PrismaFinalizationCapture },
    // CR-S04: the production retained-media stage stays fail-closed until an
    // immutable retention strategy is approved; tests override this binding.
    { provide: RetainedMediaStage, useClass: GatedRetainedMediaStage },
    { provide: VersionRepository, useClass: PrismaVersionRepository },
    OwnerVersions,
    ProjectOwnerService,
    OwnerARContent,
    PrepareTarget,
    { provide: PreparationJobs, useClass: PrismaPreparationJobs },
    { provide: TargetCompiler, useClass: MindARTargetCompiler },
    {
      provide: CALENDAR_TIME_ZONE,
      useFactory: () => {
        const timeZone = process.env.CALENDAR_TIME_ZONE ?? 'Asia/Ho_Chi_Minh';
        try {
          return new Intl.DateTimeFormat('en', { timeZone }).resolvedOptions()
            .timeZone;
        } catch {
          throw new Error(
            'CALENDAR_TIME_ZONE must be a valid calendar time zone.',
          );
        }
      },
    },
    { provide: ProjectCreationRepository, useClass: PrismaProjectCreation },
    { provide: ProjectRepository, useClass: PrismaProjectRepository },
    { provide: ReadinessRepository, useClass: PrismaReadinessRepository },
    // I11-P01: Version-only grants — one row per Version, one current credential.
    { provide: VersionShareRepository, useClass: PrismaVersionShare },
    VersionGrantService,
    OwnerVersionShares,
  ],
  exports: [CreateProject, CreateFinalization, PrepareTarget],
})
export class CalendarProjectsModule {}

import { Module } from "@nestjs/common";
import { EsusAuditService } from "./esus-audit.service";
import { EsusRateLimitGuard } from "./esus-rate-limit.guard";
import { EsusTokenService } from "./esus-token.service";
import { EsusController } from "./esus.controller";
import { EsusService } from "./esus.service";

@Module({
  controllers: [EsusController],
  providers: [
    EsusService,
    EsusTokenService,
    EsusAuditService,
    EsusRateLimitGuard,
  ],
  exports: [
    EsusService,
    EsusTokenService,
    EsusAuditService,
    EsusRateLimitGuard,
  ],
})
export class EsusModule {}
import { Module } from "@nestjs/common";
import { EsusController } from "./esus.controller";
import { EsusService } from "./esus.service";

@Module({
  controllers: [EsusController],
  providers: [EsusService],
  exports: [EsusService],
})
export class EsusModule {}
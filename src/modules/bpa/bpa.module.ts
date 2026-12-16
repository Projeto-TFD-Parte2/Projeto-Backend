import { Module } from "@nestjs/common";
import { BpaController } from "./bpa.controller";
import { BpaService } from "./bpa.service";

@Module({
  controllers: [BpaController],
  providers: [BpaService],
  exports: [BpaService],
})
export class BpaModule {}

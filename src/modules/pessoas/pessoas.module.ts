import { Module } from "@nestjs/common";
import { EsusModule } from "../esus/esus.module";
import { PessoasController } from "./pessoas.controller";
import { PessoasService } from "./pessoas.service";

@Module({
  imports: [EsusModule],
  controllers: [PessoasController],
  providers: [PessoasService],
})
export class PessoasModule {}

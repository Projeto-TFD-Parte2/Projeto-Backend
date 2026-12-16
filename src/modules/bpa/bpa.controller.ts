import { Controller, Get, Query, Res } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { BpaService } from "./bpa.service";
import { ExportarBpaQueryDto, GerarBpaQueryDto } from "./dto/bpa-query.dto";

@ApiTags("BPA")
@ApiBearerAuth()
@Controller("bpa")
export class BpaController {
  constructor(private readonly bpaService: BpaService) {}

  @Get("preview")
  @ApiOperation({
    summary:
      "Retorna a prévia estruturada do relatório BPA (BPA-C ou BPA-I) e o conteúdo magnético DATASUS",
  })
  gerarPreview(@Query() query: GerarBpaQueryDto) {
    return this.bpaService.gerarPreview(query);
  }

  @Get("export")
  @ApiOperation({
    summary:
      "Faz o download do relatório BPA nos formatos PDF (formulário oficial), TXT (BPA Magnético DATASUS) ou CSV",
  })
  exportar(@Query() query: ExportarBpaQueryDto, @Res() res: Response) {
    const { buffer, filename, contentType } =
      this.bpaService.exportarRelatorio(query);

    res.setHeader("Content-Type", contentType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`,
    );
    res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");
    res.send(buffer);
  }
}

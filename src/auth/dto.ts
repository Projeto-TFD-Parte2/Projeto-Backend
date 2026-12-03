import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEmail, IsOptional, IsString, MinLength } from "class-validator";

export class LoginDto {
  @ApiPropertyOptional({
    description: "Email ou CPF do usuario. Campo recomendado para login.",
    example: "motorista@local.com",
  })
  @IsOptional()
  @IsString()
  login?: string;

  @ApiPropertyOptional({
    description: "Email do usuario. Mantido por compatibilidade.",
    example: "motorista@local.com",
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({
    description: "CPF do motorista vinculado ao usuario motorista.",
    example: "12345678901",
  })
  @IsOptional()
  @IsString()
  cpf?: string;

  @ApiProperty({ example: "motorista123" })
  @IsString()
  @MinLength(6)
  password: string;
}

import { IsString, MinLength, IsOptional } from 'class-validator';

export class CreateReportDto {
  @IsString()
  @MinLength(1)
  declare auditId: string;

  @IsString()
  @MinLength(2)
  declare title: string;
}

import { IsString, MinLength, IsOptional, IsArray, IsEnum } from 'class-validator';

export class CreateAuditDto {
  @IsString()
  @MinLength(2)
  declare title: string;

  @IsOptional()
  @IsString()
  declare description?: string;

  @IsString()
  @MinLength(2)
  declare framework: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  declare documentIds?: string[];
}

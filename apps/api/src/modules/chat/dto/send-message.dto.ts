import { IsString, MinLength, IsOptional, IsArray } from 'class-validator';

export class SendMessageDto {
  @IsString()
  @MinLength(1)
  declare message: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  declare documentIds?: string[];
}

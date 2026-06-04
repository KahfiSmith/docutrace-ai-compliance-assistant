import { IsString, MinLength, IsOptional, IsArray } from 'class-validator';

export class CreateChatSessionDto {
  @IsString()
  @MinLength(1)
  declare title: string;
}

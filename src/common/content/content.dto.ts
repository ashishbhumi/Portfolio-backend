import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsMongoId } from 'class-validator';

export class PublishDto {
  @ApiProperty() @IsBoolean() published: boolean;
}

export class ReorderDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMaxSize(500)
  @ArrayUnique()
  @IsMongoId({ each: true })
  ids: string[];
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
/** http(s) URLs; localhost allowed (dev uploads are served from the API). */
export const URL_OPTS = {
  require_protocol: true,
  require_tld: false,
  protocols: ['http', 'https'],
};

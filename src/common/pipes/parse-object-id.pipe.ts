import { HttpStatus, Injectable, PipeTransform } from '@nestjs/common';
import { isValidObjectId } from 'mongoose';

import { AppException } from '@/common/exceptions/app.exception';
import { ErrorCode } from '@/common/exceptions/error-codes';

/** @Param('id', ParseObjectIdPipe): 400 "Invalid id" instead of a CastError. */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value) || !isValidObjectId(value)) {
      throw new AppException(ErrorCode.BAD_REQUEST, 'Invalid id', HttpStatus.BAD_REQUEST, {
        id: 'Invalid id',
      });
    }
    return value;
  }
}

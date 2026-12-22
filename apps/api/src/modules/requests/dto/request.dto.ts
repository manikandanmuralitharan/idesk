import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RequestPriority, RequestStatus } from '@idesk/shared';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateRequestDto {
  @ApiProperty({ minLength: 3, maxLength: 160 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Title is required' })
  @IsNotEmpty({ message: 'Title is required' })
  @MinLength(3, { message: 'Title must be at least 3 characters' })
  @MaxLength(160, { message: 'Title must not exceed 160 characters' })
  title!: string;

  @ApiProperty({ minLength: 10, maxLength: 5000 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Description is required' })
  @IsNotEmpty({ message: 'Description is required' })
  @MinLength(10, { message: 'Description must be at least 10 characters' })
  @MaxLength(5000, { message: 'Description must not exceed 5000 characters' })
  description!: string;

  @ApiProperty({ enum: RequestPriority })
  @IsEnum(RequestPriority, {
    message: 'Priority must be one of LOW, MEDIUM, HIGH, CRITICAL',
  })
  priority!: RequestPriority;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4', { message: 'createdById must be a valid UUID' })
  createdById?: string;
}

export class UpdateRequestStatusDto {
  @ApiProperty({ enum: RequestStatus })
  @IsEnum(RequestStatus, {
    message: 'Status must be one of OPEN, IN_PROGRESS, RESOLVED',
  })
  status!: RequestStatus;

  @ApiPropertyOptional({ minLength: 5, maxLength: 2000 })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Resolution note must be a string' })
  @MaxLength(2000, {
    message: 'Resolution note must not exceed 2000 characters',
  })
  resolutionNote?: string;
}

export class AssignRequestDto {
  @ApiPropertyOptional({ nullable: true, format: 'uuid' })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID('4', { message: 'assignedToId must be a valid UUID or null' })
  assignedToId!: string | null;
}

import { ApiProperty } from '@nestjs/swagger';
import { RolUsuario } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class AsignacionDto {
  @ApiProperty({ enum: RolUsuario })
  @IsEnum(RolUsuario)
  rol: RolUsuario;

  @ApiProperty({ example: 'Derecho Urbanístico' })
  @IsString()
  @MinLength(1)
  temaPrincipal: string;
}

export class CreateUserDto {
  @ApiProperty({ example: 'curador@biblioteca.local' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'María' })
  @IsString()
  @MinLength(1)
  nombres: string;

  @ApiProperty({ example: 'García' })
  @IsString()
  @MinLength(1)
  apellidos: string;

  @ApiProperty({ type: [AsignacionDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AsignacionDto)
  asignaciones: AsignacionDto[];
}

export class UpdateUserDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MinLength(1)
  nombres?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MinLength(1)
  apellidos?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  isActivo?: boolean;
}

export class AddAsignacionDto extends AsignacionDto {}

import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RolUsuario } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { AddAsignacionDto, CreateUserDto, UpdateUserDto } from './dto/users.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(RolesGuard)
@Roles(RolUsuario.ADMINISTRADOR)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiOperation({ summary: 'Crear usuario interno (admin)' })
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar usuarios internos' })
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener usuario por ID' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar datos del usuario' })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Post(':id/regenerate-password')
  @ApiOperation({ summary: 'Regenerar contraseña temporal' })
  regeneratePassword(@Param('id') id: string) {
    return this.usersService.regeneratePassword(id);
  }

  @Post(':id/asignaciones')
  @ApiOperation({ summary: 'Añadir asignación funcional' })
  addAsignacion(@Param('id') id: string, @Body() dto: AddAsignacionDto) {
    return this.usersService.addAsignacion(id, dto);
  }

  @Delete(':id/asignaciones/:asignacionId')
  @ApiOperation({ summary: 'Eliminar asignación funcional' })
  removeAsignacion(@Param('id') id: string, @Param('asignacionId') asignacionId: string) {
    return this.usersService.removeAsignacion(id, asignacionId);
  }
}

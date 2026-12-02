import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty({ required: true, description: 'Contraseña actual' })
  @IsNotEmpty({ message: 'La contraseña actual es obligatoria.' })
  @IsString({ message: 'La contraseña actual no es válida.' })
  currentPassword: string;

  @ApiProperty({ required: true, description: 'Nueva contraseña' })
  @IsNotEmpty({ message: 'La nueva contraseña es obligatoria.' })
  @IsString({ message: 'La nueva contraseña no es válida.' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  @MaxLength(72, { message: 'La contraseña no puede tener más de 72 caracteres.' })
  newPassword: string;
}

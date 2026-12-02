import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../decorators/public.decorator';
import { ResetPasswordUseCase } from '../../application/use-cases/reset-password.use-case';
import { ChangePasswordUseCase } from '../../application/use-cases/change-password.use-case';
import { ResetPasswordDto } from '../../application/dtos/reset-password.dto';
import { ChangePasswordDto } from '../../application/dtos/change-password.dto';

@ApiTags('Auth')
@Controller('auth')
export class PasswordResetController {
  constructor(
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
  ) {}

  @ApiOperation({
    summary: 'Recuperar contraseña verificando correo, nombre y apellido',
  })
  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto, @Req() req: { ip?: string }) {
    return this.resetPasswordUseCase.execute(dto, req.ip ?? 'unknown');
  }

  @ApiOperation({ summary: 'Cambiar la contraseña estando con sesión iniciada' })
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @Post('change-password')
  changePassword(
    @Body() dto: ChangePasswordDto,
    @Req() req: { user: { userId: string } },
  ) {
    return this.changePasswordUseCase.execute(req.user.userId, dto);
  }
}

import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import type { IUserRepository } from 'src/modules/users/domain/interfaces/user.repository.interface';
import { ResetPasswordDto } from '../dtos/reset-password.dto';
import { AttemptLimiter } from '../services/attempt-limiter';

const MAX_FAILS_PER_EMAIL = 5;
const MAX_FAILS_PER_IP = 20;

// Mismo mensaje exista o no el correo, para no revelar qué cuentas hay
const MISMATCH_MESSAGE =
  'Los datos no coinciden con ninguna cuenta. Verifica tu correo, nombre y apellido.';

// Compara nombres sin importar mayúsculas, acentos ni espacios de más
const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/**
 * Recuperación de contraseña SIN correo ni tablas nuevas: la identidad se
 * comprueba con correo + nombre + apellido registrados.
 */
@Injectable()
export class ResetPasswordUseCase {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepository: IUserRepository,
    private readonly limiter: AttemptLimiter,
    private readonly config: ConfigService,
  ) {}

  async execute(dto: ResetPasswordDto, ip: string) {
    const email = dto.email.trim().toLowerCase();
    const emailKey = `reset:email:${email}`;
    const ipKey = `reset:ip:${ip}`;

    this.limiter.assertAllowed(emailKey, MAX_FAILS_PER_EMAIL);
    this.limiter.assertAllowed(ipKey, MAX_FAILS_PER_IP);

    const user = await this.userRepository.findByEmail(email);
    const matches =
      !!user &&
      user.active &&
      normalize(user.name) === normalize(dto.name) &&
      normalize(user.lastname) === normalize(dto.lastname);

    if (!matches || !user) {
      this.limiter.registerFailure(emailKey);
      this.limiter.registerFailure(ipKey);
      throw new BadRequestException(MISMATCH_MESSAGE);
    }

    // Una cuenta ADMIN con solo "nombre + correo" sería muy fácil de tomar.
    // Se puede permitir con ALLOW_ADMIN_SELF_RESET=true en el .env.
    if (
      user.role === 'ADMIN' &&
      this.config.get<string>('ALLOW_ADMIN_SELF_RESET') !== 'true'
    ) {
      throw new ForbiddenException(
        'Las cuentas de administrador no pueden recuperarse desde aquí. Contacta al responsable del sistema.',
      );
    }

    const hashed = await bcrypt.hash(dto.newPassword, 10);
    await this.userRepository.update(user.id, { password: hashed });
    this.limiter.clear(emailKey);

    return { message: 'Contraseña actualizada correctamente.' };
  }
}

import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import type { IUserRepository } from 'src/modules/users/domain/interfaces/user.repository.interface';
import { ChangePasswordDto } from '../dtos/change-password.dto';
import { AttemptLimiter } from '../services/attempt-limiter';

const MAX_FAILS_PER_USER = 5;

@Injectable()
export class ChangePasswordUseCase {
  constructor(
    @Inject('IUserRepository')
    private readonly userRepository: IUserRepository,
    private readonly limiter: AttemptLimiter,
  ) {}

  async execute(userId: string, dto: ChangePasswordDto) {
    const key = `change:user:${userId}`;
    this.limiter.assertAllowed(key, MAX_FAILS_PER_USER);

    const user = await this.userRepository.findById(userId);
    if (!user || !user.active) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    const isMatch = await bcrypt.compare(dto.currentPassword, user.password);
    if (!isMatch) {
      this.limiter.registerFailure(key);
      // 400 y no 401: el frontend cierra la sesión con cualquier 401
      throw new BadRequestException('La contraseña actual es incorrecta.');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'La nueva contraseña debe ser distinta a la actual.',
      );
    }

    const hashed = await bcrypt.hash(dto.newPassword, 10);
    await this.userRepository.update(user.id, { password: hashed });
    this.limiter.clear(key);

    return { message: 'Contraseña actualizada correctamente.' };
  }
}

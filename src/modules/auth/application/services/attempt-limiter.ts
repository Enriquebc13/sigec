import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

/**
 * Límite de intentos fallidos EN MEMORIA (no usa la base de datos).
 * Se reinicia al reiniciar el servidor, y si algún día corres varias
 * instancias del backend cada una llevará su propia cuenta.
 */
@Injectable()
export class AttemptLimiter {
  private readonly WINDOW_MS = 15 * 60_000;
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  /** Lanza 429 si la llave ya llegó al máximo de fallos en la ventana. */
  assertAllowed(key: string, max: number): void {
    const entry = this.read(key);
    if (entry && entry.count >= max) {
      const minutes = Math.ceil((entry.resetAt - Date.now()) / 60_000);
      throw new HttpException(
        `Demasiados intentos. Inténtalo de nuevo en ${minutes} minuto(s).`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  registerFailure(key: string): void {
    const entry = this.read(key);
    if (entry) {
      entry.count += 1;
    } else {
      this.sweep();
      this.hits.set(key, { count: 1, resetAt: Date.now() + this.WINDOW_MS });
    }
  }

  clear(key: string): void {
    this.hits.delete(key);
  }

  private read(key: string) {
    const entry = this.hits.get(key);
    if (entry && entry.resetAt <= Date.now()) {
      this.hits.delete(key);
      return undefined;
    }
    return entry;
  }

  // Evita que el mapa crezca sin límite
  private sweep() {
    if (this.hits.size < 5000) return;
    const now = Date.now();
    for (const [key, entry] of this.hits) {
      if (entry.resetAt <= now) this.hits.delete(key);
    }
  }
}

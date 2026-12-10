import { HttpErrorResponse } from '@angular/common/http';

/**
 * Mensaje para mostrar al usuario a partir de un error HTTP.
 * Los microservicios (GlobalExceptionHandler) y el Gateway responden con
 * { timestamp, status, error, message, path }: se muestra `message` y,
 * si no viene, el texto por defecto de cada pantalla.
 */
export function mensajeDeError(err: HttpErrorResponse | null | undefined, porDefecto: string): string {
  if (err?.status === 0) {
    return 'No se pudo conectar con el servidor.';
  }
  const mensaje = err?.error?.message;
  return typeof mensaje === 'string' && mensaje.trim() ? mensaje : porDefecto;
}

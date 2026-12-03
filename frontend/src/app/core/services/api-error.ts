import { HttpErrorResponse } from '@angular/common/http';

export function apiErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const responseError =
      typeof error.error === 'object' &&
      error.error !== null &&
      'error' in error.error &&
      typeof error.error.error === 'string'
        ? error.error.error
        : null;
    if (responseError) {
      return responseError;
    }
    if (error.status === 0) {
      return 'Backend non raggiungibile. Verifica che il server sia avviato.';
    }
    return `Richiesta non riuscita (${error.status}).`;
  }
  return error instanceof Error ? error.message : 'Si è verificato un errore inatteso.';
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 401;
}

import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LocalStorageService {
  read<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch {
      return null;
    }
  }

  write<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // storage non disponibile (es. quota): si ignora, l'app resta in memoria
    }
  }

  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // noop
    }
  }
}

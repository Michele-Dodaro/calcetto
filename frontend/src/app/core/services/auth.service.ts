import { Injectable, inject, signal } from '@angular/core';
import { LocalStorageService } from './local-storage.service';
import { GameApiService } from './game-api.service';

const PLAYER_KEY = 'calcetto.currentUser';
const GROUP_CODE_KEY = 'calcetto.groupCode';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storage = inject(LocalStorageService);
  private readonly api = inject(GameApiService);

  readonly groupAccessCode = signal<string | null>(this.storage.read<string>(GROUP_CODE_KEY));
  readonly currentPlayerId = signal<string | null>(
    this.groupAccessCode() ? this.storage.read<string>(PLAYER_KEY) : null,
  );

  async verifyGroupCode(code: string): Promise<void> {
    const trimmed = code.trim();
    if (!trimmed) {
      throw new Error('Inserisci il codice di accesso.');
    }
    this.logout();
    await this.api.verifyAccessCode(trimmed);
    this.groupAccessCode.set(trimmed);
    this.storage.write(GROUP_CODE_KEY, trimmed);
  }

  login(playerId: string): void {
    const trimmed = playerId.trim();
    if (!this.groupAccessCode()) {
      throw new Error('Verifica prima il codice di accesso.');
    }
    if (!trimmed) {
      throw new Error('Seleziona un giocatore.');
    }
    this.currentPlayerId.set(trimmed);
    this.storage.write(PLAYER_KEY, trimmed);
  }

  changePlayer(): void {
    this.currentPlayerId.set(null);
    this.storage.remove(PLAYER_KEY);
  }

  logout(): void {
    this.changePlayer();
    this.groupAccessCode.set(null);
    this.storage.remove(GROUP_CODE_KEY);
  }
}

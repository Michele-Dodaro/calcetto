import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MatchService } from './core/services/match.service';
import { PlayerPickerComponent } from './features/matches/player-picker/player-picker.component';

@Component({
  imports: [RouterOutlet, PlayerPickerComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly matchService = inject(MatchService);
}



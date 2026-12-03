import { Component, computed, effect, input, output, signal } from '@angular/core';

export interface CalendarDay {
  /** 'YYYY-MM-DD', vuoto per le celle di riempimento */
  date: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  /** numero di partite prenotate nel giorno */
  matches: number;
}

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const MONTHS = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
];

function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Genera la griglia mensile (lunedì primo). Funzione pura, testabile. */
export function buildMonthGrid(year: number, month: number, today: Date, marked: Map<string, number>): CalendarDay[] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // offset lunedì=0 … domenica=6
  const leading = (first.getDay() + 6) % 7;
  const todayIso = toIso(today);
  const cells: CalendarDay[] = [];

  for (let i = 0; i < leading; i++) {
    cells.push({ date: '', day: 0, inMonth: false, isToday: false, isPast: false, matches: 0 });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const date = toIso(new Date(year, month, d));
    cells.push({
      date,
      day: d,
      inMonth: true,
      isToday: date === todayIso,
      isPast: date < todayIso,
      matches: marked.get(date) ?? 0,
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ date: '', day: 0, inMonth: false, isToday: false, isPast: false, matches: 0 });
  }
  return cells;
}

@Component({
  selector: 'app-calendar',
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.css',
})
export class CalendarComponent {
  /** data selezionata 'YYYY-MM-DD' (per la modalità selezione) */
  readonly selectedDate = input<string | null>(null);
  /** false = i giorni passati sono cliccabili (solo visualizzazione) */
  readonly disablePast = input<boolean>(true);
  /** mappa data → n. partite (indicatori) */
  readonly markedDates = input<Map<string, number>>(new Map());

  readonly daySelect = output<string>();

  protected readonly weekdays = WEEKDAYS;
  protected readonly today = new Date();
  protected readonly year = signal(this.today.getFullYear());
  protected readonly month = signal(this.today.getMonth());

  protected readonly monthLabel = computed(() => `${MONTHS[this.month()]} ${this.year()}`);
  protected readonly grid = computed(() =>
    buildMonthGrid(this.year(), this.month(), this.today, this.markedDates()),
  );

  constructor() {
    effect(() => {
      const selected = this.selectedDate();
      if (!selected) return;

      const [year, month, day] = selected.split('-').map(Number);
      const parsed = new Date(year, (month ?? 1) - 1, day);
      if (
        parsed.getFullYear() === year &&
        parsed.getMonth() === (month ?? 1) - 1 &&
        parsed.getDate() === day
      ) {
        this.year.set(year);
        this.month.set(month - 1);
      }
    });
  }

  protected prevMonth(): void {
    const m = this.month();
    if (m === 0) {
      this.month.set(11);
      this.year.update((y) => y - 1);
    } else {
      this.month.set(m - 1);
    }
  }

  protected nextMonth(): void {
    const m = this.month();
    if (m === 11) {
      this.month.set(0);
      this.year.update((y) => y + 1);
    } else {
      this.month.set(m + 1);
    }
  }

  protected select(day: CalendarDay): void {
    if (!day.inMonth) return;
    if (this.disablePast() && day.isPast) return;
    this.daySelect.emit(day.date);
  }
}

import { CalendarDay, buildMonthGrid } from './calendar.component';
import { TestBed } from '@angular/core/testing';
import { CalendarComponent } from './calendar.component';

const TODAY = new Date(2026, 11, 3); // 3 dicembre 2026 (giovedì)

describe('buildMonthGrid', () => {
  it('dicembre 2026 inizia di martedì (1 cella vuota in testa)', () => {
    const grid = buildMonthGrid(2026, 11, TODAY, new Map());
    const firstInMonth = grid.findIndex((c) => c.inMonth);
    expect(firstInMonth).toBe(1); // solo lunedì vuoto
    expect(grid[firstInMonth].date).toBe('2026-12-01');
    expect(grid).toHaveLength(35); // 1 + 31 → 5 settimane
  });

  it('marca i giorni con partite', () => {
    const marked = new Map([['2026-12-10', 2]]);
    const grid = buildMonthGrid(2026, 11, TODAY, marked);
    const day10 = grid.find((c) => c.date === '2026-12-10')!;
    expect(day10.matches).toBe(2);
  });

  it('segna oggi e i giorni passati', () => {
    const grid = buildMonthGrid(2026, 11, TODAY, new Map());
    const today = grid.find((c) => c.date === '2026-12-03')!;
    expect(today.isToday).toBe(true);
    expect(today.isPast).toBe(false);
    expect(grid.find((c) => c.date === '2026-12-01')!.isPast).toBe(true);
  });

  it('febbraio non bisestile 2027: 28 giorni, griglia di 4 settimane', () => {
    const grid = buildMonthGrid(2027, 1, TODAY, new Map());
    expect(grid.filter((c) => c.inMonth)).toHaveLength(28);
    expect(grid).toHaveLength(28);
  });
});

describe('CalendarComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CalendarComponent] });
  });

  it('mostra il mese di una data selezionata precompilata', async () => {
    const fixture = TestBed.createComponent(CalendarComponent);
    fixture.componentRef.setInput('selectedDate', '2027-01-15');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.month-label')?.textContent,
    ).toContain('Gennaio 2027');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.day.selected')?.textContent?.trim(),
    ).toBe('15');
  });
});

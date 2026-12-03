import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';
import { apiAuthInterceptor } from '../services/api-auth.interceptor';

describe('authGuard', () => {
  const state = { url: '/matches' } as RouterStateSnapshot;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([apiAuthInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('rimanda al login senza identità', async () => {
    const result = await TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, state),
    );

    expect(result instanceof UrlTree).toBe(true);
    expect((result as UrlTree).queryParams['returnUrl']).toBe('/matches');
  });

  it('carica lo stato dal backend prima di convalidare l’identità persistita', async () => {
    localStorage.setItem('calcetto.groupCode', '"codice"');
    localStorage.setItem('calcetto.currentUser', '"p-01"');

    const resultPromise = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, state),
    );
    const request = http.expectOne('http://localhost:8080/api/v1/state');
    expect(request.request.headers.get('X-Group-Code')).toBe('codice');
    request.flush({
      players: [{ id: 'p-01', name: 'Giocatore 1' }],
      matches: [],
      rsvps: [],
    });

    expect(await resultPromise).toBe(true);
  });

  it('cancella un’identità persistita non presente nel gruppo', async () => {
    localStorage.setItem('calcetto.groupCode', '"codice"');
    localStorage.setItem('calcetto.currentUser', '"sconosciuto"');

    const resultPromise = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, state),
    );
    http.expectOne('http://localhost:8080/api/v1/state').flush({
      players: [{ id: 'p-01', name: 'Giocatore 1' }],
      matches: [],
      rsvps: [],
    });

    expect(await resultPromise instanceof UrlTree).toBe(true);
    expect(TestBed.inject(AuthService).currentPlayerId()).toBeNull();
  });
});

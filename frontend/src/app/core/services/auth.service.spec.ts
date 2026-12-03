import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { apiAuthInterceptor } from './api-auth.interceptor';

describe('AuthService', () => {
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

  it('verifica il codice condiviso prima di conservarlo', async () => {
    const service = TestBed.inject(AuthService);
    const verification = service.verifyGroupCode('  codice-gruppo  ');
    const request = http.expectOne('http://localhost:8080/api/v1/access');

    expect(request.request.headers.get('X-Group-Code')).toBe('codice-gruppo');
    request.flush(null, { status: 204, statusText: 'No Content' });
    await verification;

    expect(service.groupAccessCode()).toBe('codice-gruppo');
    expect(localStorage.getItem('calcetto.groupCode')).toBe('"codice-gruppo"');
  });

  it('persiste il giocatore solo dopo aver verificato il codice', async () => {
    const service = TestBed.inject(AuthService);
    const verification = service.verifyGroupCode('codice');
    http.expectOne('http://localhost:8080/api/v1/access')
      .flush(null, { status: 204, statusText: 'No Content' });
    await verification;

    service.login('p-07');

    expect(service.currentPlayerId()).toBe('p-07');
    expect(localStorage.getItem('calcetto.currentUser')).toBe('"p-07"');
  });

  it('cancella codice e giocatore al logout', async () => {
    const service = TestBed.inject(AuthService);
    const verification = service.verifyGroupCode('codice');
    http.expectOne('http://localhost:8080/api/v1/access')
      .flush(null, { status: 204, statusText: 'No Content' });
    await verification;
    service.login('p-03');

    service.logout();

    expect(service.currentPlayerId()).toBeNull();
    expect(service.groupAccessCode()).toBeNull();
    expect(localStorage.getItem('calcetto.currentUser')).toBeNull();
    expect(localStorage.getItem('calcetto.groupCode')).toBeNull();
  });
});

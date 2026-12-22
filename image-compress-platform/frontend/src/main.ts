import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ErrorHandler } from '@angular/core';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { authInterceptor } from './app/core/interceptors/auth.interceptor';
import { errorInterceptor } from './app/core/interceptors/error.interceptor';

class DebugErrorHandler implements ErrorHandler {
  handleError(error: any): void {
    console.error('ANGULAR ERROR:', error);
  }
}

window.onerror = (msg, url, line, col, err) => {
  console.error('WINDOW ERROR:', msg, url, line, col, err);
  return false;
};

window.onunhandledrejection = (ev) => {
  console.error('UNHANDLED REJECTION:', ev.reason);
};

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    { provide: ErrorHandler, useClass: DebugErrorHandler },
  ],
}).catch((err) => {
  console.error('BOOTSTRAP ERROR:', err);
});

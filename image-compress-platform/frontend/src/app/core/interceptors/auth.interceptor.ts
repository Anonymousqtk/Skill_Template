import { inject } from "@angular/core";
import { HttpInterceptorFn } from "@angular/common/http";
import { AuthService } from "../services/auth.service";

const JWT_MIN_PARTS = 3;

function isJwt(token: string | null): boolean {
  return !!token && token.split(".").length >= JWT_MIN_PARTS;
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.getToken();
  if (token && isJwt(token)) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  } else if (token) {
    auth.logout();
  }
  return next(req);
};

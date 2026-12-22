import { Injectable, inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { environment } from "../../../environments/environment";
import { Observable, map } from "rxjs";
import { AuthResponse, LoginRequest, RegisterRequest, User } from "../models/user.model";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
  correlationId: string;
}

@Injectable({ providedIn: "root" })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/auth`;

  login(req: LoginRequest): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.base}/login`, req).pipe(map(res => res.data));
  }

  register(req: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.base}/register`, req).pipe(map(res => res.data));
  }

  refresh(refreshToken: string): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.base}/refresh?refreshToken=${encodeURIComponent(refreshToken)}`, {}).pipe(map(res => res.data));
  }

  me(): Observable<User> {
    return this.http.get<ApiResponse<User>>(`${this.base}/me`).pipe(map(res => res.data));
  }

  setToken(token: string) { localStorage.setItem("token", token); }
  getToken(): string | null { return localStorage.getItem("token"); }
  setRefreshToken(token: string) { localStorage.setItem("refreshToken", token); }
  getRefreshToken(): string | null { return localStorage.getItem("refreshToken"); }
  setUser(user: User) { localStorage.setItem("user", JSON.stringify(user)); localStorage.setItem("role", user.role); }
  getUser(): User | null {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      localStorage.removeItem("user");
      localStorage.removeItem("role");
      return null;
    }
  }
  isLoggedIn(): boolean { return !!this.getToken(); }
  isAdmin(): boolean { return localStorage.getItem("role") === "ADMIN"; }
  logout() { localStorage.clear(); }
}

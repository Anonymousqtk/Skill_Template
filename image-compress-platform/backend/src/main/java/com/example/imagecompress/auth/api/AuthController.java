package com.example.imagecompress.auth.api;

import com.example.imagecompress.auth.application.AuthService;
import com.example.imagecompress.auth.application.AuthService.UserDto;
import com.example.imagecompress.common.ApiResponse;
import com.example.imagecompress.auth.api.dto.AuthResponse;
import com.example.imagecompress.auth.api.dto.LoginRequest;
import com.example.imagecompress.auth.api.dto.RegisterRequest;
import com.example.imagecompress.security.UserDetailsImpl;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        ApiResponse<AuthResponse> response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        ApiResponse<AuthResponse> response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(@RequestParam String refreshToken) {
        ApiResponse<AuthResponse> response = authService.refresh(refreshToken);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserDto>> me(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        UserDto dto = new UserDto(userDetails.getId(), userDetails.getEmail(), "", userDetails.getRole(), null);
        return ResponseEntity.ok(ApiResponse.ok(dto, "ok", java.util.UUID.randomUUID().toString()));
    }
}

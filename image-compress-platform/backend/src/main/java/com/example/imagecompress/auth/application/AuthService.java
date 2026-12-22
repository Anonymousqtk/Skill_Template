package com.example.imagecompress.auth.application;

import com.example.imagecompress.auth.api.dto.AuthResponse;
import com.example.imagecompress.auth.api.dto.LoginRequest;
import com.example.imagecompress.auth.api.dto.RegisterRequest;
import com.example.imagecompress.auth.domain.User;
import com.example.imagecompress.auth.infrastructure.UserRepository;
import com.example.imagecompress.common.ApiResponse;
import com.example.imagecompress.security.JwtService;
import com.example.imagecompress.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public ApiResponse<AuthResponse> register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            return ApiResponse.error("Email đã được sử dụng", java.util.UUID.randomUUID().toString());
        }

        User user = new User();
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName());
        user.setRole(User.Role.USER);
        user = userRepository.save(user);

        UserDetailsImpl ud = new UserDetailsImpl(user.getId(), user.getEmail(), user.getPassword(), user.getRole().name());
        String accessToken = jwtService.generateAccessToken(ud);
        String refreshToken = jwtService.generateRefreshToken(ud);

        AuthResponse resp = new AuthResponse(accessToken, refreshToken, "Bearer", toUserDto(user));
        return ApiResponse.ok(resp, "Đăng ký thành công", java.util.UUID.randomUUID().toString());
    }

    public ApiResponse<AuthResponse> login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
            .orElseThrow(() -> new IllegalArgumentException("Email hoặc mật khẩu không chính xác"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Email hoặc mật khẩu không chính xác");
        }

        UserDetailsImpl ud = new UserDetailsImpl(user.getId(), user.getEmail(), user.getPassword(), user.getRole().name());
        String accessToken = jwtService.generateAccessToken(ud);
        String refreshToken = jwtService.generateRefreshToken(ud);

        AuthResponse resp = new AuthResponse(accessToken, refreshToken, "Bearer", toUserDto(user));
        return ApiResponse.ok(resp, "Đăng nhập thành công", java.util.UUID.randomUUID().toString());
    }

    public ApiResponse<AuthResponse> refresh(String refreshToken) {
        String email = jwtService.extractUsername(refreshToken);
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new IllegalArgumentException("Refresh token không hợp lệ"));

        UserDetailsImpl ud = new UserDetailsImpl(user.getId(), user.getEmail(), user.getPassword(), user.getRole().name());
        if (!jwtService.isTokenValid(refreshToken, ud)) {
            throw new IllegalArgumentException("Refresh token đã hết hạn hoặc không hợp lệ");
        }

        String accessToken = jwtService.generateAccessToken(ud);
        String newRefreshToken = jwtService.generateRefreshToken(ud);

        AuthResponse resp = new AuthResponse(accessToken, newRefreshToken, "Bearer", toUserDto(user));
        return ApiResponse.ok(resp, "Làm mới token thành công", java.util.UUID.randomUUID().toString());
    }

    public User getUserById(UUID id) {
        return userRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng"));
    }

    private UserDto toUserDto(User user) {
        return new UserDto(user.getId(), user.getEmail(), user.getFullName(), user.getRole().name(), user.getCreatedAt());
    }

    public record UserDto(UUID id, String email, String fullName, String role, java.time.Instant createdAt) {}
}

package com.example.imagecompress.common;

import com.example.imagecompress.auth.api.dto.AuthResponse;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestControllerAdvice
@RequiredArgsConstructor
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ProblemDetail> handleIllegalArgument(IllegalArgumentException ex) {
        ProblemDetail pd = ProblemDetail.builder()
            .type("https://api.imagecompress.local/problems/validation-error")
            .title("Validation failed")
            .status(400)
            .detail(ex.getMessage())
            .instance("/api/v1")
            .correlationId(UUID.randomUUID().toString())
            .build();
        return ResponseEntity.badRequest().body(pd);
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleNotFound(EntityNotFoundException ex) {
        ProblemDetail pd = ProblemDetail.builder()
            .type("https://api.imagecompress.local/problems/not-found")
            .title("Not found")
            .status(404)
            .detail(ex.getMessage())
            .instance("/api/v1")
            .correlationId(UUID.randomUUID().toString())
            .build();
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(pd);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> handleValidation(MethodArgumentNotValidException ex) {
        List<ProblemDetail.FieldError> errors = ex.getBindingResult().getFieldErrors().stream()
            .map(fe -> new ProblemDetail.FieldError(fe.getField(), fe.getDefaultMessage()))
            .collect(Collectors.toList());
        ProblemDetail pd = ProblemDetail.builder()
            .type("https://api.imagecompress.local/problems/validation-error")
            .title("Validation failed")
            .status(400)
            .detail("Dữ liệu đầu vào không hợp lệ")
            .instance("/api/v1")
            .correlationId(UUID.randomUUID().toString())
            .errors(errors)
            .build();
        return ResponseEntity.badRequest().body(pd);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ProblemDetail> handleMessageNotReadable(HttpMessageNotReadableException ex) {
        ProblemDetail pd = ProblemDetail.builder()
            .type("https://api.imagecompress.local/problems/invalid-request")
            .title("Invalid request")
            .status(400)
            .detail("Không thể đọc yêu cầu: " + ex.getMessage())
            .instance("/api/v1")
            .correlationId(UUID.randomUUID().toString())
            .build();
        return ResponseEntity.badRequest().body(pd);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ProblemDetail> handleMethodNotSupported(HttpRequestMethodNotSupportedException ex) {
        ProblemDetail pd = ProblemDetail.builder()
            .type("https://api.imagecompress.local/problems/method-not-allowed")
            .title("Method not allowed")
            .status(405)
            .detail("Phương thức không được hỗ trợ: " + ex.getMessage())
            .instance("/api/v1")
            .correlationId(UUID.randomUUID().toString())
            .build();
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).body(pd);
    }

    @ExceptionHandler(MissingServletRequestPartException.class)
    public ResponseEntity<ProblemDetail> handleMissingPart(MissingServletRequestPartException ex) {
        ProblemDetail pd = ProblemDetail.builder()
            .type("https://api.imagecompress.local/problems/validation-error")
            .title("Missing request part")
            .status(400)
            .detail("Thiếu phần yêu cầu: " + ex.getMessage())
            .instance("/api/v1")
            .correlationId(UUID.randomUUID().toString())
            .build();
        return ResponseEntity.badRequest().body(pd);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleGeneric(Exception ex) {
        log.error("Unhandled exception", ex);
        ProblemDetail pd = ProblemDetail.builder()
            .type("https://api.imagecompress.local/problems/internal")
            .title("Internal server error")
            .status(500)
            .detail("Có lỗi xảy ra trên hệ thống")
            .instance("/api/v1")
            .correlationId(UUID.randomUUID().toString())
            .build();
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(pd);
    }
}

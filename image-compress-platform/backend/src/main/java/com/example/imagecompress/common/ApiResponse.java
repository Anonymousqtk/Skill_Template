package com.example.imagecompress.common;

import java.time.Instant;
import java.util.List;
import lombok.Builder;
import lombok.Value;

@Builder
@Value
public class ApiResponse<T> {
    boolean success;
    String message;
    T data;
    Instant timestamp;
    String correlationId;

    public static <T> ApiResponse<T> ok(T data, String message, String correlationId) {
        return ApiResponse.<T>builder()
            .success(true)
            .message(message)
            .data(data)
            .timestamp(Instant.now())
            .correlationId(correlationId)
            .build();
    }

    public static <T> ApiResponse<T> error(String message, String correlationId) {
        return ApiResponse.<T>builder()
            .success(false)
            .message(message)
            .timestamp(Instant.now())
            .correlationId(correlationId)
            .build();
    }
}

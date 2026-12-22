package com.example.imagecompress.common;

import java.util.List;
import lombok.Builder;
import lombok.Value;

@Builder
@Value
public class ProblemDetail {
    String type;
    String title;
    int status;
    String detail;
    String instance;
    String correlationId;
    List<FieldError> errors;

    @Value
    public static class FieldError {
        String field;
        String message;
    }
}

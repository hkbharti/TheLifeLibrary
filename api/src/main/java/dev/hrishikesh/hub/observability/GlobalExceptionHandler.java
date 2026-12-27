package dev.hrishikesh.hub.observability;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.time.Instant;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

/**
 * Standardized RFC 7807 Problem Details (application/problem+json) error responses
 * enriched with correlation requestId and UTC timestamp.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ProblemDetail> handleResponseStatus(
        ResponseStatusException ex,
        HttpServletRequest request
    ) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(
            ex.getStatusCode(),
            ex.getReason() != null ? ex.getReason() : ex.getStatusCode().toString()
        );
        enrich(pd, request, ex.getStatusCode().value());
        return ResponseEntity.status(ex.getStatusCode())
            .contentType(MediaType.APPLICATION_PROBLEM_JSON)
            .body(pd);
    }

    @ExceptionHandler({MethodArgumentTypeMismatchException.class, HttpMessageNotReadableException.class})
    public ResponseEntity<ProblemDetail> handleBadRequest(
        Exception ex,
        HttpServletRequest request
    ) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(
            HttpStatus.BAD_REQUEST,
            "Invalid request parameter or malformed JSON payload."
        );
        enrich(pd, request, HttpStatus.BAD_REQUEST.value());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
            .contentType(MediaType.APPLICATION_PROBLEM_JSON)
            .body(pd);
    }

    private void enrich(ProblemDetail pd, HttpServletRequest request, int statusCode) {
        pd.setType(URI.create("https://thelifelibrary.dev/errors/http-" + statusCode));
        pd.setInstance(URI.create(request.getRequestURI()));
        String reqId = MDC.get(RequestCorrelationFilter.MDC_KEY);
        if (reqId != null && !reqId.isBlank()) {
            pd.setProperty("requestId", reqId);
        }
        pd.setProperty("timestamp", Instant.now().toString());
    }
}

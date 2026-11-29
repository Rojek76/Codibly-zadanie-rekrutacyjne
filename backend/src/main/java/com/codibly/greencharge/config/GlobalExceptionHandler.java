package com.codibly.greencharge.config;

import com.codibly.greencharge.energy.NoChargingWindowException;
import com.codibly.greencharge.energy.client.EnergyDataUnavailableException;
import com.codibly.greencharge.reservation.ReservationExceptions.ConflictException;
import com.codibly.greencharge.reservation.ReservationExceptions.InvalidReservationException;
import com.codibly.greencharge.reservation.ReservationExceptions.NotFoundException;
import org.springframework.context.MessageSourceResolvable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.util.stream.Collectors;

/**
 * All errors are returned as RFC 9457 problem details, so the frontend can always show {@code detail}.
 * Other framework errors (missing header, bad JSON, wrong param type...) are handled by the base class.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(EnergyDataUnavailableException.class)
    ProblemDetail handleEnergyDataUnavailable(EnergyDataUnavailableException e) {
        return problem(HttpStatus.SERVICE_UNAVAILABLE, "Energy data unavailable",
                "Energy mix data is temporarily unavailable. Please try again in a moment.");
    }

    @ExceptionHandler(NoChargingWindowException.class)
    ProblemDetail handleNoChargingWindow(NoChargingWindowException e) {
        return problem(HttpStatus.UNPROCESSABLE_CONTENT, "Not enough forecast data", e.getMessage());
    }

    @ExceptionHandler(InvalidReservationException.class)
    ProblemDetail handleInvalidReservation(InvalidReservationException e) {
        return problem(HttpStatus.BAD_REQUEST, "Invalid reservation", e.getMessage());
    }

    @ExceptionHandler(NotFoundException.class)
    ProblemDetail handleNotFound(NotFoundException e) {
        return problem(HttpStatus.NOT_FOUND, "Not found", e.getMessage());
    }

    @ExceptionHandler(ConflictException.class)
    ProblemDetail handleConflict(ConflictException e) {
        return problem(HttpStatus.CONFLICT, "Conflict", e.getMessage());
    }

    /**
     * Invalid request body: list every field message instead of the generic "Invalid request content."
     */
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
                                                                  HttpHeaders headers,
                                                                  HttpStatusCode status,
                                                                  WebRequest request) {
        String detail = ex.getBindingResult().getFieldErrors().stream()
                .map(FieldError::getDefaultMessage)
                .collect(Collectors.joining("; "));
        return ResponseEntity.status(status).body(problem(HttpStatus.BAD_REQUEST, "Validation failed", detail));
    }

    /**
     * Invalid request param / header (e.g. hours=9): same idea as above.
     */
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(HandlerMethodValidationException ex,
                                                                            HttpHeaders headers,
                                                                            HttpStatusCode status,
                                                                            WebRequest request) {
        String detail = ex.getParameterValidationResults().stream()
                .flatMap(result -> result.getResolvableErrors().stream())
                .map(MessageSourceResolvable::getDefaultMessage)
                .distinct()
                .collect(Collectors.joining("; "));
        return ResponseEntity.status(status).body(problem(HttpStatus.BAD_REQUEST, "Validation failed", detail));
    }

    private static ProblemDetail problem(HttpStatus status, String title, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        return problem;
    }
}

package com.codibly.greencharge.config;

import com.codibly.greencharge.energy.NoChargingWindowException;
import com.codibly.greencharge.energy.client.EnergyDataUnavailableException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * All errors are returned as RFC 9457 problem details, so the frontend can always show {@code detail}.
 * Validation and other framework errors are handled by the base class.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(EnergyDataUnavailableException.class)
    ProblemDetail handleEnergyDataUnavailable(EnergyDataUnavailableException e) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
                "Energy mix data is temporarily unavailable. Please try again in a moment.");
        problem.setTitle("Energy data unavailable");
        return problem;
    }

    @ExceptionHandler(NoChargingWindowException.class)
    ProblemDetail handleNoChargingWindow(NoChargingWindowException e) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_CONTENT, e.getMessage());
        problem.setTitle("Not enough forecast data");
        return problem;
    }
}

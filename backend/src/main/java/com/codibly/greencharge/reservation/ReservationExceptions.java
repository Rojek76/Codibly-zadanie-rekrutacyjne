package com.codibly.greencharge.reservation;

/**
 * Business errors of the reservation module. Each maps to one HTTP status in the global exception handler.
 */
public final class ReservationExceptions {

    private ReservationExceptions() {
    }

    /** 400 - request is well-formed but breaks a booking rule. */
    public static class InvalidReservationException extends RuntimeException {
        public InvalidReservationException(String message) {
            super(message);
        }
    }

    /** 404 - charger or reservation doesn't exist (or isn't yours). */
    public static class NotFoundException extends RuntimeException {
        public NotFoundException(String message) {
            super(message);
        }
    }

    /** 409 - the time slot is already taken, or the reservation can't be changed any more. */
    public static class ConflictException extends RuntimeException {
        public ConflictException(String message) {
            super(message);
        }
    }
}

package com.codibly.greencharge.reservation.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.OffsetDateTime;

/**
 * @param chargerId     charger to book
 * @param startTime     start of the booking, ISO-8601 with offset, e.g. {@code 2026-11-30T14:00:00Z}
 * @param durationHours length in full hours, 1-6
 */
public record CreateReservationRequest(
        @NotNull(message = "Choose a charger")
        Long chargerId,

        @NotNull(message = "Start time is required")
        OffsetDateTime startTime,

        @NotNull(message = "Duration is required")
        @Min(value = 1, message = "A reservation lasts at least 1 hour")
        @Max(value = 6, message = "A reservation can last at most 6 hours")
        Integer durationHours
) {
}

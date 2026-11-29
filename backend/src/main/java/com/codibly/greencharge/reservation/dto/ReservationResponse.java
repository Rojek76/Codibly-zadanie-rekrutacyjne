package com.codibly.greencharge.reservation.dto;

import com.codibly.greencharge.reservation.Reservation;
import com.codibly.greencharge.reservation.ReservationStatus;

import java.time.Duration;
import java.time.Instant;

public record ReservationResponse(
        Long id,
        Long chargerId,
        String chargerCode,
        String chargerName,
        String chargerLocation,
        Instant startTime,
        Instant endTime,
        int durationHours,
        ReservationStatus status,
        Instant createdAt
) {

    public static ReservationResponse from(Reservation r) {
        return new ReservationResponse(
                r.getId(),
                r.getCharger().getId(),
                r.getCharger().getCode(),
                r.getCharger().getName(),
                r.getCharger().getLocation(),
                r.getStartTime(),
                r.getEndTime(),
                (int) Duration.between(r.getStartTime(), r.getEndTime()).toHours(),
                r.getStatus(),
                r.getCreatedAt());
    }
}

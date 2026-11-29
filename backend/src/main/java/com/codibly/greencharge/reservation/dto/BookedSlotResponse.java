package com.codibly.greencharge.reservation.dto;

import com.codibly.greencharge.reservation.Reservation;

import java.time.Instant;

/**
 * A booked time range shown in the calendar. Other users' bookings are visible only as "taken",
 * without any details about who made them.
 */
public record BookedSlotResponse(
        Long chargerId,
        Instant startTime,
        Instant endTime,
        boolean mine,
        Long reservationId
) {

    public static BookedSlotResponse from(Reservation r, String currentUserId) {
        boolean mine = r.getUserId().equals(currentUserId);
        return new BookedSlotResponse(r.getCharger().getId(), r.getStartTime(), r.getEndTime(),
                mine, mine ? r.getId() : null);
    }
}

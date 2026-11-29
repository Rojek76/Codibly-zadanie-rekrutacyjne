package com.codibly.greencharge.reservation;

import com.codibly.greencharge.charger.Charger;
import com.codibly.greencharge.charger.ChargerRepository;
import com.codibly.greencharge.reservation.ReservationExceptions.ConflictException;
import com.codibly.greencharge.reservation.ReservationExceptions.InvalidReservationException;
import com.codibly.greencharge.reservation.ReservationExceptions.NotFoundException;
import com.codibly.greencharge.reservation.dto.BookedSlotResponse;
import com.codibly.greencharge.reservation.dto.CreateReservationRequest;
import com.codibly.greencharge.reservation.dto.ReservationResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class ReservationService {

    static final int MIN_HOURS = 1;
    static final int MAX_HOURS = 6;
    /** How far ahead a booking can be made. */
    static final Duration MAX_ADVANCE = Duration.ofDays(30);
    /** Calendar queries are limited so a single request can't pull the whole table. */
    static final Duration MAX_CALENDAR_RANGE = Duration.ofDays(31);

    private final ReservationRepository reservationRepository;
    private final ChargerRepository chargerRepository;
    private final Clock clock;

    public ReservationService(ReservationRepository reservationRepository,
                              ChargerRepository chargerRepository,
                              Clock clock) {
        this.reservationRepository = reservationRepository;
        this.chargerRepository = chargerRepository;
        this.clock = clock;
    }

    @Transactional
    public ReservationResponse create(String userId, CreateReservationRequest request) {
        Instant now = clock.instant();
        Instant start = request.startTime().toInstant();
        int hours = request.durationHours();
        validateTime(start, hours, now);

        Charger charger = chargerRepository.findById(request.chargerId())
                .orElseThrow(() -> new NotFoundException("Charger %d does not exist".formatted(request.chargerId())));
        Instant end = start.plus(Duration.ofHours(hours));

        if (reservationRepository.existsOverlapping(charger.getId(), start, end)) {
            throw slotTaken(charger);
        }

        try {
            Reservation saved = reservationRepository.saveAndFlush(new Reservation(charger, userId, start, end, now));
            return ReservationResponse.from(saved);
        } catch (DataIntegrityViolationException e) {
            // another request booked the same slot between our check and the insert;
            // the EXCLUDE constraint in the database caught it
            if (String.valueOf(e.getMostSpecificCause().getMessage()).contains("reservation_no_overlap")) {
                throw slotTaken(charger);
            }
            throw e;
        }
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> findMine(String userId) {
        return reservationRepository.findActiveByUser(userId).stream()
                .map(ReservationResponse::from)
                .toList();
    }

    @Transactional
    public void cancel(String userId, Long reservationId) {
        Reservation reservation = reservationRepository.findByIdAndUserId(reservationId, userId)
                .orElseThrow(() -> new NotFoundException("Reservation %d not found".formatted(reservationId)));

        if (reservation.getStatus() == ReservationStatus.CANCELLED) {
            return; // cancelling twice is not an error
        }
        Instant now = clock.instant();
        if (!reservation.getEndTime().isAfter(now)) {
            throw new ConflictException("This reservation has already ended and can't be cancelled");
        }
        reservation.cancel(now);
    }

    @Transactional(readOnly = true)
    public List<BookedSlotResponse> findBookedSlots(String userId, Instant from, Instant to) {
        if (!to.isAfter(from)) {
            throw new InvalidReservationException("'to' must be after 'from'");
        }
        if (Duration.between(from, to).compareTo(MAX_CALENDAR_RANGE) > 0) {
            throw new InvalidReservationException("The calendar range can be at most 31 days");
        }
        return reservationRepository.findActiveBetween(from, to).stream()
                .map(r -> BookedSlotResponse.from(r, userId))
                .toList();
    }

    private static void validateTime(Instant start, int hours, Instant now) {
        if (hours < MIN_HOURS || hours > MAX_HOURS) {
            throw new InvalidReservationException("A reservation must last between 1 and 6 full hours");
        }
        if (start.isBefore(now)) {
            throw new InvalidReservationException("A reservation can't start in the past");
        }
        if (start.isAfter(now.plus(MAX_ADVANCE))) {
            throw new InvalidReservationException("Reservations can be made at most 30 days ahead");
        }
        // keeps bookings aligned with the half-hour slots of the energy forecast
        boolean onHalfHour = start.truncatedTo(ChronoUnit.MINUTES).equals(start)
                && start.atZone(java.time.ZoneOffset.UTC).getMinute() % 30 == 0;
        if (!onHalfHour) {
            throw new InvalidReservationException("A reservation must start on a full hour or half past");
        }
    }

    private static ConflictException slotTaken(Charger charger) {
        return new ConflictException(
                "Charger %s is already booked for part of this time. Pick another time or charger."
                        .formatted(charger.getCode()));
    }
}

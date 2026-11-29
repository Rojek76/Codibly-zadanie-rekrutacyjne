package com.codibly.greencharge.reservation;

import com.codibly.greencharge.charger.Charger;
import com.codibly.greencharge.charger.ChargerRepository;
import com.codibly.greencharge.reservation.ReservationExceptions.ConflictException;
import com.codibly.greencharge.reservation.ReservationExceptions.InvalidReservationException;
import com.codibly.greencharge.reservation.ReservationExceptions.NotFoundException;
import com.codibly.greencharge.reservation.dto.BookedSlotResponse;
import com.codibly.greencharge.reservation.dto.CreateReservationRequest;
import com.codibly.greencharge.reservation.dto.ReservationResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ReservationServiceTest {

    private static final Instant NOW = Instant.parse("2026-11-29T15:10:00Z");
    private static final String USER = "user-1234";

    private final ReservationRepository reservations = mock(ReservationRepository.class);
    private final ChargerRepository chargers = mock(ChargerRepository.class);
    private final ReservationService service =
            new ReservationService(reservations, chargers, Clock.fixed(NOW, ZoneOffset.UTC));

    private Charger charger;

    @BeforeEach
    void setUp() {
        charger = new Charger("LDN-01", "King's Cross Hub", "London", new BigDecimal("150.0"), "CCS2");
        ReflectionTestUtils.setField(charger, "id", 1L);
        when(chargers.findById(1L)).thenReturn(Optional.of(charger));
        when(reservations.saveAndFlush(any())).thenAnswer(inv -> {
            Reservation r = inv.getArgument(0);
            ReflectionTestUtils.setField(r, "id", 10L);
            return r;
        });
    }

    private static CreateReservationRequest request(String start, int hours) {
        return new CreateReservationRequest(1L, OffsetDateTime.parse(start), hours);
    }

    @Test
    void createsReservationWithEndTimeFromDuration() {
        ReservationResponse result = service.create(USER, request("2026-11-30T10:00:00Z", 3));

        assertThat(result.id()).isEqualTo(10L);
        assertThat(result.startTime()).isEqualTo(Instant.parse("2026-11-30T10:00:00Z"));
        assertThat(result.endTime()).isEqualTo(Instant.parse("2026-11-30T13:00:00Z"));
        assertThat(result.durationHours()).isEqualTo(3);
        assertThat(result.chargerCode()).isEqualTo("LDN-01");
        assertThat(result.status()).isEqualTo(ReservationStatus.ACTIVE);
    }

    @Test
    void acceptsStartGivenWithTimeZoneOffset() {
        // 11:30 in Warsaw = 10:30 UTC
        ReservationResponse result = service.create(USER, request("2026-11-30T11:30:00+01:00", 1));

        assertThat(result.startTime()).isEqualTo(Instant.parse("2026-11-30T10:30:00Z"));
    }

    @Test
    void acceptsTheNextHalfHourSlot() {
        assertThat(service.create(USER, request("2026-11-29T15:30:00Z", 1))).isNotNull();
    }

    @Test
    void rejectsStartInThePast() {
        assertThatThrownBy(() -> service.create(USER, request("2026-11-29T15:00:00Z", 1)))
                .isInstanceOf(InvalidReservationException.class)
                .hasMessageContaining("past");
        verify(reservations, never()).saveAndFlush(any());
    }

    @ParameterizedTest
    @ValueSource(ints = {0, 7, -1})
    void rejectsDurationOutsideOneToSixHours(int hours) {
        assertThatThrownBy(() -> service.create(USER, request("2026-11-30T10:00:00Z", hours)))
                .isInstanceOf(InvalidReservationException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {"2026-11-30T10:15:00Z", "2026-11-30T10:00:30Z"})
    void rejectsStartNotOnFullOrHalfHour(String start) {
        assertThatThrownBy(() -> service.create(USER, request(start, 1)))
                .isInstanceOf(InvalidReservationException.class)
                .hasMessageContaining("full hour");
    }

    @Test
    void rejectsBookingTooFarAhead() {
        assertThatThrownBy(() -> service.create(USER, request("2027-01-15T10:00:00Z", 1)))
                .isInstanceOf(InvalidReservationException.class)
                .hasMessageContaining("30 days");
    }

    @Test
    void rejectsUnknownCharger() {
        when(chargers.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(USER,
                new CreateReservationRequest(99L, OffsetDateTime.parse("2026-11-30T10:00:00Z"), 1)))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void rejectsOverlappingReservationOfTheSameCharger() {
        Instant start = Instant.parse("2026-11-30T10:00:00Z");
        Instant end = Instant.parse("2026-11-30T12:00:00Z");
        when(reservations.existsOverlapping(1L, start, end)).thenReturn(true);

        assertThatThrownBy(() -> service.create(USER, request("2026-11-30T10:00:00Z", 2)))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("LDN-01");
        verify(reservations, never()).saveAndFlush(any());
    }

    @Test
    void turnsDatabaseOverlapConstraintIntoConflict() {
        // two requests passed the overlap check at the same time; the DB constraint rejects the second
        var cause = new SQLException("conflicting key value violates exclusion constraint \"reservation_no_overlap\"");
        doThrow(new DataIntegrityViolationException("insert", cause)).when(reservations).saveAndFlush(any());

        assertThatThrownBy(() -> service.create(USER, request("2026-11-30T10:00:00Z", 1)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void doesNotHideOtherDatabaseErrors() {
        doThrow(new DataIntegrityViolationException("insert", new SQLException("something else")))
                .when(reservations).saveAndFlush(any());

        assertThatThrownBy(() -> service.create(USER, request("2026-11-30T10:00:00Z", 1)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void cancelMarksReservationAsCancelled() {
        Reservation reservation = reservation("2026-11-30T10:00:00Z", "2026-11-30T12:00:00Z");
        when(reservations.findByIdAndUserId(10L, USER)).thenReturn(Optional.of(reservation));

        service.cancel(USER, 10L);

        assertThat(reservation.getStatus()).isEqualTo(ReservationStatus.CANCELLED);
        assertThat(reservation.getCancelledAt()).isEqualTo(NOW);
    }

    @Test
    void cancellingTwiceIsNotAnError() {
        Reservation reservation = reservation("2026-11-30T10:00:00Z", "2026-11-30T12:00:00Z");
        reservation.cancel(NOW.minusSeconds(60));
        when(reservations.findByIdAndUserId(10L, USER)).thenReturn(Optional.of(reservation));

        service.cancel(USER, 10L);

        assertThat(reservation.getCancelledAt()).isEqualTo(NOW.minusSeconds(60));
    }

    @Test
    void canCancelReservationThatIsInProgress() {
        Reservation reservation = reservation("2026-11-29T15:00:00Z", "2026-11-29T16:00:00Z");
        when(reservations.findByIdAndUserId(10L, USER)).thenReturn(Optional.of(reservation));

        service.cancel(USER, 10L);

        assertThat(reservation.getStatus()).isEqualTo(ReservationStatus.CANCELLED);
    }

    @Test
    void cannotCancelFinishedReservation() {
        Reservation reservation = reservation("2026-11-29T12:00:00Z", "2026-11-29T14:00:00Z");
        when(reservations.findByIdAndUserId(10L, USER)).thenReturn(Optional.of(reservation));

        assertThatThrownBy(() -> service.cancel(USER, 10L)).isInstanceOf(ConflictException.class);
    }

    @Test
    void cannotCancelSomeoneElsesReservation() {
        when(reservations.findByIdAndUserId(anyLong(), any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.cancel("someone-else", 10L)).isInstanceOf(NotFoundException.class);
    }

    @Test
    void calendarHidesDetailsOfOtherUsersBookings() {
        Reservation mine = reservation("2026-11-30T10:00:00Z", "2026-11-30T12:00:00Z");
        Reservation theirs = new Reservation(charger, "other-user", Instant.parse("2026-11-30T12:00:00Z"),
                Instant.parse("2026-11-30T13:00:00Z"), NOW);
        ReflectionTestUtils.setField(theirs, "id", 11L);
        when(reservations.findActiveBetween(any(), any())).thenReturn(List.of(mine, theirs));

        List<BookedSlotResponse> slots = service.findBookedSlots(USER,
                Instant.parse("2026-11-30T00:00:00Z"), Instant.parse("2026-12-01T00:00:00Z"));

        assertThat(slots).extracting(BookedSlotResponse::mine).containsExactly(true, false);
        assertThat(slots.get(0).reservationId()).isEqualTo(10L);
        assertThat(slots.get(1).reservationId()).isNull();
    }

    @Test
    void calendarRejectsInvalidRange() {
        Instant from = Instant.parse("2026-11-30T00:00:00Z");

        assertThatThrownBy(() -> service.findBookedSlots(USER, from, from))
                .isInstanceOf(InvalidReservationException.class);
        assertThatThrownBy(() -> service.findBookedSlots(USER, from, from.plusSeconds(32L * 86_400)))
                .isInstanceOf(InvalidReservationException.class);
    }

    private Reservation reservation(String start, String end) {
        Reservation r = new Reservation(charger, USER, Instant.parse(start), Instant.parse(end), NOW.minusSeconds(3600));
        ReflectionTestUtils.setField(r, "id", 10L);
        return r;
    }
}

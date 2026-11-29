package com.codibly.greencharge.reservation;

import com.codibly.greencharge.reservation.dto.BookedSlotResponse;
import com.codibly.greencharge.reservation.dto.CreateReservationRequest;
import com.codibly.greencharge.reservation.dto.ReservationResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * There are no user accounts: the frontend generates a random id once, keeps it in the browser
 * and sends it in the {@value #USER_HEADER} header. It only scopes "my reservations" - it's not authentication.
 */
@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    static final String USER_HEADER = "X-User-Id";
    private static final String USER_ID_PATTERN = "^[A-Za-z0-9-]{8,64}$";
    private static final String USER_ID_MESSAGE = "X-User-Id must be 8-64 letters, digits or dashes";

    private final ReservationService reservationService;

    public ReservationController(ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @PostMapping
    public ResponseEntity<ReservationResponse> create(
            @RequestHeader(USER_HEADER) @Pattern(regexp = USER_ID_PATTERN, message = USER_ID_MESSAGE) String userId,
            @Valid @RequestBody CreateReservationRequest request) {
        ReservationResponse created = reservationService.create(userId, request);
        var location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    public List<ReservationResponse> findMine(
            @RequestHeader(USER_HEADER) @Pattern(regexp = USER_ID_PATTERN, message = USER_ID_MESSAGE) String userId) {
        return reservationService.findMine(userId);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancel(
            @RequestHeader(USER_HEADER) @Pattern(regexp = USER_ID_PATTERN, message = USER_ID_MESSAGE) String userId,
            @PathVariable Long id) {
        reservationService.cancel(userId, id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Booked slots of all chargers in a time range, for the calendar view.
     */
    @GetMapping("/calendar")
    public List<BookedSlotResponse> calendar(
            @RequestHeader(value = USER_HEADER, required = false) String userId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime to) {
        return reservationService.findBookedSlots(userId, from.toInstant(), to.toInstant());
    }
}

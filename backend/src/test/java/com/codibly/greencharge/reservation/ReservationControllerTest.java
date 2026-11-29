package com.codibly.greencharge.reservation;

import com.codibly.greencharge.reservation.ReservationExceptions.ConflictException;
import com.codibly.greencharge.reservation.ReservationExceptions.NotFoundException;
import com.codibly.greencharge.reservation.dto.CreateReservationRequest;
import com.codibly.greencharge.reservation.dto.ReservationResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ReservationController.class)
class ReservationControllerTest {

    private static final String USER = "user-1234";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ReservationService reservationService;

    private static ReservationResponse sample() {
        return new ReservationResponse(10L, 1L, "LDN-01", "King's Cross Hub", "London",
                Instant.parse("2026-11-30T10:00:00Z"), Instant.parse("2026-11-30T12:00:00Z"), 2,
                ReservationStatus.ACTIVE, Instant.parse("2026-11-29T15:00:00Z"));
    }

    @Test
    void createReturns201WithLocation() throws Exception {
        when(reservationService.create(eq(USER), any(CreateReservationRequest.class))).thenReturn(sample());

        mockMvc.perform(post("/api/reservations")
                        .header("X-User-Id", USER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"chargerId":1,"startTime":"2026-11-30T10:00:00Z","durationHours":2}
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", containsString("/api/reservations/10")))
                .andExpect(jsonPath("$.endTime").value("2026-11-30T12:00:00Z"))
                .andExpect(jsonPath("$.chargerCode").value("LDN-01"));
    }

    @Test
    void createValidatesBodyAndListsAllProblems() throws Exception {
        mockMvc.perform(post("/api/reservations")
                        .header("X-User-Id", USER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"startTime":"2026-11-30T10:00:00Z","durationHours":7}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("at most 6 hours")))
                .andExpect(jsonPath("$.detail", containsString("Choose a charger")));
        verifyNoInteractions(reservationService);
    }

    @Test
    void createRejectsMalformedJson() throws Exception {
        mockMvc.perform(post("/api/reservations")
                        .header("X-User-Id", USER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"chargerId\":1,\"startTime\":\"tomorrow\",\"durationHours\":1}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createReturns409WhenSlotIsTaken() throws Exception {
        when(reservationService.create(eq(USER), any())).thenThrow(new ConflictException("Charger LDN-01 is already booked"));

        mockMvc.perform(post("/api/reservations")
                        .header("X-User-Id", USER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"chargerId":1,"startTime":"2026-11-30T10:00:00Z","durationHours":1}
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Charger LDN-01 is already booked"));
    }

    @Test
    void requiresValidUserIdHeader() throws Exception {
        mockMvc.perform(get("/api/reservations"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/reservations").header("X-User-Id", "x"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/reservations").header("X-User-Id", "<script>alert(1)</script>"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(reservationService);
    }

    @Test
    void listsOwnReservations() throws Exception {
        when(reservationService.findMine(USER)).thenReturn(List.of(sample()));

        mockMvc.perform(get("/api/reservations").header("X-User-Id", USER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(10));
    }

    @Test
    void cancelReturns204() throws Exception {
        mockMvc.perform(delete("/api/reservations/10").header("X-User-Id", USER))
                .andExpect(status().isNoContent());
    }

    @Test
    void cancelReturns404ForUnknownReservation() throws Exception {
        doThrow(new NotFoundException("Reservation 99 not found")).when(reservationService).cancel(USER, 99L);

        mockMvc.perform(delete("/api/reservations/99").header("X-User-Id", USER))
                .andExpect(status().isNotFound());
    }

    @Test
    void calendarWorksWithoutUserHeader() throws Exception {
        when(reservationService.findBookedSlots(eq(null), any(), any())).thenReturn(List.of());

        mockMvc.perform(get("/api/reservations/calendar")
                        .param("from", "2026-11-30T00:00:00Z")
                        .param("to", "2026-12-07T00:00:00Z"))
                .andExpect(status().isOk());
    }
}

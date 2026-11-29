package com.codibly.greencharge.energy;

import com.codibly.greencharge.energy.client.CarbonIntensityClient;
import com.codibly.greencharge.energy.client.GenerationInterval;
import com.codibly.greencharge.energy.dto.DailyMixResponse;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static com.codibly.greencharge.energy.TestSlots.flat;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class EnergyMixServiceTest {

    private static final ZoneId LONDON = ZoneId.of("Europe/London");

    private final CarbonIntensityClient client = mock(CarbonIntensityClient.class);

    private EnergyMixService serviceAt(String now) {
        return new EnergyMixService(client, Clock.fixed(Instant.parse(now), ZoneOffset.UTC), LONDON);
    }

    @Test
    void averagesEachFuelAndCleanSharePerDay() {
        Instant day1 = Instant.parse("2026-11-29T00:00:00Z"); // UK winter time = UTC
        List<GenerationInterval> slots = new ArrayList<>();
        slots.add(new GenerationInterval(day1, day1.plusSeconds(1800),
                Map.of("wind", 40.0, "nuclear", 20.0, "gas", 40.0)));
        slots.add(new GenerationInterval(day1.plusSeconds(1800), day1.plusSeconds(3600),
                Map.of("wind", 60.0, "solar", 10.0, "gas", 30.0)));
        when(client.getGeneration(any(), any())).thenReturn(slots);

        List<DailyMixResponse> days = serviceAt("2026-11-29T10:00:00Z").getDailyMix();

        DailyMixResponse today = days.getFirst();
        assertThat(today.date()).isEqualTo(LocalDate.parse("2026-11-29"));
        assertThat(today.fuels())
                .containsEntry("wind", 50.0)
                .containsEntry("gas", 35.0)
                .containsEntry("nuclear", 10.0) // missing in the 2nd slot -> counts as 0
                .containsEntry("solar", 5.0);
        assertThat(today.fuels().keySet()).first().isEqualTo("wind"); // biggest share first
        assertThat(today.cleanEnergyShare()).isEqualTo(65.0); // (60 + 70) / 2
        assertThat(today.slotCount()).isEqualTo(2);
        assertThat(today.complete()).isFalse();
    }

    @Test
    void returnsThreeDaysAndMarksMissingDataInsteadOfFailing() {
        Instant day1 = Instant.parse("2026-11-29T00:00:00Z");
        List<GenerationInterval> slots = new ArrayList<>(flat(day1, 48, 50)); // full today
        slots.addAll(flat(day1.plusSeconds(86_400), 10, 80)); // part of tomorrow, nothing after
        when(client.getGeneration(any(), any())).thenReturn(slots);

        List<DailyMixResponse> days = serviceAt("2026-11-29T10:00:00Z").getDailyMix();

        assertThat(days).extracting(DailyMixResponse::date).containsExactly(
                LocalDate.parse("2026-11-29"), LocalDate.parse("2026-11-30"), LocalDate.parse("2026-12-01"));
        assertThat(days.get(0).complete()).isTrue();
        assertThat(days.get(1).slotCount()).isEqualTo(10);
        assertThat(days.get(1).complete()).isFalse();
        assertThat(days.get(1).cleanEnergyShare()).isEqualTo(80.0);
        assertThat(days.get(2).slotCount()).isZero();
        assertThat(days.get(2).cleanEnergyShare()).isNull();
        assertThat(days.get(2).fuels()).isEmpty();
    }

    @Test
    void ignoresSlotThatStartsBeforeToday() {
        Instant day1 = Instant.parse("2026-11-29T00:00:00Z");
        List<GenerationInterval> slots = new ArrayList<>(flat(day1.minusSeconds(1800), 1, 0)); // 23:30 yesterday
        slots.addAll(flat(day1, 2, 100));
        when(client.getGeneration(any(), any())).thenReturn(slots);

        DailyMixResponse today = serviceAt("2026-11-29T10:00:00Z").getDailyMix().getFirst();

        assertThat(today.slotCount()).isEqualTo(2);
        assertThat(today.cleanEnergyShare()).isEqualTo(100.0);
    }

    @Test
    void usesUkLocalDaysDuringSummerTime() {
        when(client.getGeneration(any(), any())).thenReturn(List.of());

        // 23:30 UTC on 30 June is already 1 July in London (BST = UTC+1)
        List<DailyMixResponse> days = serviceAt("2026-06-30T23:30:00Z").getDailyMix();

        assertThat(days.getFirst().date()).isEqualTo(LocalDate.parse("2026-07-01"));
        verify(client).getGeneration(Instant.parse("2026-06-30T23:00:00Z"), Instant.parse("2026-07-03T23:00:00Z"));
    }

    @Test
    void expectsFewerSlotsOnTheDayClocksGoForward() {
        when(client.getGeneration(any(), any())).thenReturn(List.of());

        // 29 March 2026: clocks go forward in the UK, the day has 23 hours
        DailyMixResponse day = serviceAt("2026-03-29T12:00:00Z").getDailyMix().getFirst();

        assertThat(day.expectedSlotCount()).isEqualTo(46);
    }
}

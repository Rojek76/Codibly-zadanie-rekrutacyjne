package com.codibly.greencharge.energy;

import com.codibly.greencharge.energy.client.CarbonIntensityClient;
import com.codibly.greencharge.energy.client.GenerationInterval;
import com.codibly.greencharge.energy.dto.ChargingWindowResponse;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;

import static com.codibly.greencharge.energy.TestSlots.flat;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ChargingWindowServiceTest {

    private static final Instant NOW = Instant.parse("2026-11-29T15:00:00Z");
    private static final Instant TOMORROW = Instant.parse("2026-11-30T00:00:00Z");
    private static final Instant IN_THREE_DAYS = Instant.parse("2026-12-02T00:00:00Z");

    private final CarbonIntensityClient client = mock(CarbonIntensityClient.class);
    private final ChargingWindowService service = new ChargingWindowService(
            client, Clock.fixed(NOW, ZoneOffset.UTC), ZoneId.of("Europe/London"));

    @Test
    void searchesTomorrowAndTheDayAfter() {
        List<GenerationInterval> data = new ArrayList<>(flat(TOMORROW, 96, 40));
        data.set(50, TestSlots.slot(data.get(50).from(), 90));
        data.set(51, TestSlots.slot(data.get(51).from(), 90));
        when(client.getGeneration(TOMORROW, IN_THREE_DAYS)).thenReturn(data);

        ChargingWindowResponse result = service.findBestWindow(1);

        assertThat(result.start()).isEqualTo(Instant.parse("2026-12-01T01:00:00Z"));
        assertThat(result.end()).isEqualTo(Instant.parse("2026-12-01T02:00:00Z"));
        assertThat(result.cleanEnergyShare()).isEqualTo(90.0);
        assertThat(result.durationHours()).isEqualTo(1);
        assertThat(result.searchedFrom()).isEqualTo(TOMORROW);
        assertThat(result.searchedTo()).isEqualTo(IN_THREE_DAYS);
    }

    @Test
    void ignoresSlotsOutsideTheForecastPeriod() {
        // the API can return a slot from just before the requested range - here it's the cleanest one
        List<GenerationInterval> data = new ArrayList<>(flat(TOMORROW.minusSeconds(1800), 1, 100));
        data.addAll(flat(TOMORROW, 4, 30));
        when(client.getGeneration(TOMORROW, IN_THREE_DAYS)).thenReturn(data);

        ChargingWindowResponse result = service.findBestWindow(1);

        assertThat(result.start()).isEqualTo(TOMORROW);
        assertThat(result.cleanEnergyShare()).isEqualTo(30.0);
    }

    @Test
    void failsWithClearErrorWhenForecastIsTooShort() {
        when(client.getGeneration(TOMORROW, IN_THREE_DAYS)).thenReturn(flat(TOMORROW, 5, 50));

        assertThatThrownBy(() -> service.findBestWindow(3))
                .isInstanceOf(NoChargingWindowException.class)
                .hasMessageContaining("3 consecutive hour");
    }

    @Test
    void rejectsHoursOutOfRange() {
        assertThatThrownBy(() -> service.findBestWindow(0)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.findBestWindow(7)).isInstanceOf(IllegalArgumentException.class);
    }
}

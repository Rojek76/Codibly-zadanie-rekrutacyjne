package com.codibly.greencharge.energy;

import com.codibly.greencharge.energy.client.CarbonIntensityClient;
import com.codibly.greencharge.energy.client.GenerationInterval;
import com.codibly.greencharge.energy.dto.ChargingWindowResponse;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
public class ChargingWindowService {

    public static final int MIN_HOURS = 1;
    public static final int MAX_HOURS = 6;
    static final int FORECAST_DAYS = 2;

    private final CarbonIntensityClient client;
    private final Clock clock;
    private final ZoneId zone;

    public ChargingWindowService(CarbonIntensityClient client, Clock clock, ZoneId businessZone) {
        this.client = client;
        this.clock = clock;
        this.zone = businessZone;
    }

    /**
     * Finds the cleanest window in the forecast for the next two days (tomorrow and the day after,
     * UK local time). The window may start on one day and end on the next.
     */
    public ChargingWindowResponse findBestWindow(int hours) {
        if (hours < MIN_HOURS || hours > MAX_HOURS) {
            throw new IllegalArgumentException("Charging time must be between 1 and 6 hours");
        }

        LocalDate today = LocalDate.now(clock.withZone(zone));
        Instant from = today.plusDays(1).atStartOfDay(zone).toInstant();
        Instant to = today.plusDays(1 + FORECAST_DAYS).atStartOfDay(zone).toInstant();

        List<GenerationInterval> slots = client.getGeneration(from, to).stream()
                .filter(s -> !s.from().isBefore(from) && !s.to().isAfter(to))
                .toList();

        ChargingWindowFinder.Window window = ChargingWindowFinder.findCleanest(slots, hours)
                .orElseThrow(() -> new NoChargingWindowException(hours));

        return new ChargingWindowResponse(window.start(), window.end(), hours,
                CleanEnergy.round(window.cleanEnergyShare()), from, to);
    }
}

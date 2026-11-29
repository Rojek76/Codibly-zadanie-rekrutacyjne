package com.codibly.greencharge.energy;

import com.codibly.greencharge.energy.client.CarbonIntensityClient;
import com.codibly.greencharge.energy.client.GenerationInterval;
import com.codibly.greencharge.energy.dto.DailyMixResponse;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class EnergyMixService {

    static final int DAYS = 3; // today, tomorrow, the day after
    private static final Duration SLOT = Duration.ofMinutes(30);

    private final CarbonIntensityClient client;
    private final Clock clock;
    private final ZoneId zone;

    public EnergyMixService(CarbonIntensityClient client, Clock clock, ZoneId businessZone) {
        this.client = client;
        this.clock = clock;
        this.zone = businessZone;
    }

    public List<DailyMixResponse> getDailyMix() {
        LocalDate today = LocalDate.now(clock.withZone(zone));
        Instant from = startOf(today);
        Instant to = startOf(today.plusDays(DAYS));

        List<GenerationInterval> slots = client.getGeneration(from, to);

        List<DailyMixResponse> result = new ArrayList<>();
        for (int i = 0; i < DAYS; i++) {
            LocalDate day = today.plusDays(i);
            Instant dayStart = startOf(day);
            Instant dayEnd = startOf(day.plusDays(1));
            // a slot belongs to the day it starts in; this also drops the extra slot the API
            // returns from before the requested range
            List<GenerationInterval> daySlots = slots.stream()
                    .filter(s -> !s.from().isBefore(dayStart) && s.from().isBefore(dayEnd))
                    .toList();
            int expected = (int) (Duration.between(dayStart, dayEnd).toMinutes() / SLOT.toMinutes());
            result.add(summarize(day, daySlots, expected));
        }
        return result;
    }

    private DailyMixResponse summarize(LocalDate day, List<GenerationInterval> slots, int expected) {
        if (slots.isEmpty()) {
            return new DailyMixResponse(day, Map.of(), null, 0, expected, false);
        }

        Map<String, Double> sums = new HashMap<>();
        for (GenerationInterval slot : slots) {
            slot.mix().forEach((fuel, perc) -> sums.merge(fuel, perc, Double::sum));
        }
        // a fuel missing from a slot counts as 0% in that slot, so we always divide by the slot count
        Map<String, Double> averages = new LinkedHashMap<>();
        sums.entrySet().stream()
                .sorted(Map.Entry.<String, Double>comparingByValue(Comparator.reverseOrder()))
                .forEach(e -> averages.put(e.getKey(), CleanEnergy.round(e.getValue() / slots.size())));

        double cleanShare = slots.stream()
                .mapToDouble(s -> CleanEnergy.share(s.mix()))
                .average()
                .orElse(0);

        return new DailyMixResponse(day, averages, CleanEnergy.round(cleanShare),
                slots.size(), expected, slots.size() >= expected);
    }

    private Instant startOf(LocalDate day) {
        return day.atStartOfDay(zone).toInstant();
    }
}

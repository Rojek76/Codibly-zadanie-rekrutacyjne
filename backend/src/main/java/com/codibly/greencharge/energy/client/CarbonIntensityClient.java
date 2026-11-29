package com.codibly.greencharge.energy.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Thin wrapper over the public GB Carbon Intensity API.
 * See https://carbon-intensity.github.io/api-definitions/#get-generation-from-to
 */
public class CarbonIntensityClient {

    private static final Logger log = LoggerFactory.getLogger(CarbonIntensityClient.class);

    // The API uses minutes precision and a literal Z, e.g. 2026-11-29T00:00Z
    private static final DateTimeFormatter API_FORMAT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm'Z'").withZone(ZoneOffset.UTC);

    private final RestClient restClient;

    public CarbonIntensityClient(RestClient restClient) {
        this.restClient = restClient;
    }

    /**
     * Returns half-hour generation mix slots between {@code from} and {@code to}, sorted by start time.
     * Note: the API may return a slot that starts slightly before {@code from}, and fewer slots than
     * requested (forecast horizon is limited), so callers should filter and not assume completeness.
     */
    public List<GenerationInterval> getGeneration(Instant from, Instant to) {
        GenerationResponse response;
        try {
            response = restClient.get()
                    // built as a plain path on purpose: URI variables would get ':' encoded as %3A
                    .uri("/generation/" + API_FORMAT.format(from) + "/" + API_FORMAT.format(to))
                    .retrieve()
                    .body(GenerationResponse.class);
        } catch (RestClientException e) {
            log.warn("Carbon Intensity API call failed: {}", e.getMessage());
            throw new EnergyDataUnavailableException("Energy mix data provider is unavailable", e);
        }

        if (response == null || response.data() == null) {
            throw new EnergyDataUnavailableException("Energy mix data provider returned no data");
        }

        return response.data().stream()
                .map(CarbonIntensityClient::toInterval)
                .filter(Objects::nonNull)
                .sorted((a, b) -> a.from().compareTo(b.from()))
                .toList();
    }

    private static GenerationInterval toInterval(GenerationData data) {
        if (data.from() == null || data.to() == null || data.generationmix() == null) {
            return null;
        }
        try {
            Map<String, Double> mix = new HashMap<>();
            for (FuelShare share : data.generationmix()) {
                if (share.fuel() != null && share.perc() != null) {
                    mix.merge(share.fuel().toLowerCase(), share.perc(), Double::sum);
                }
            }
            return new GenerationInterval(parse(data.from()), parse(data.to()), mix);
        } catch (DateTimeParseException e) {
            log.warn("Skipping slot with unparsable time: {} - {}", data.from(), data.to());
            return null;
        }
    }

    private static Instant parse(String value) {
        return OffsetDateTime.parse(value).toInstant();
    }

    // --- API response shape (only the fields we use) ---

    record GenerationResponse(List<GenerationData> data) {
    }

    record GenerationData(String from, String to, List<FuelShare> generationmix) {
    }

    record FuelShare(String fuel, Double perc) {
    }
}

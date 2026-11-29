package com.codibly.greencharge.energy.client;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class CarbonIntensityClientTest {

    private static final Instant FROM = Instant.parse("2026-11-29T00:00:00Z");
    private static final Instant TO = Instant.parse("2026-11-29T01:00:00Z");
    private static final String URL = "https://api.test/generation/2026-11-29T00:00Z/2026-11-29T01:00Z";

    private MockRestServiceServer server;
    private CarbonIntensityClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://api.test");
        server = MockRestServiceServer.bindTo(builder).build();
        client = new CarbonIntensityClient(builder.build());
    }

    @Test
    void parsesSlotsAndSortsThemByStartTime() {
        server.expect(requestTo(URL)).andRespond(withSuccess("""
                {"data":[
                  {"from":"2026-11-29T00:30Z","to":"2026-11-29T01:00Z",
                   "generationmix":[{"fuel":"wind","perc":60.0},{"fuel":"gas","perc":40.0}]},
                  {"from":"2026-11-29T00:00Z","to":"2026-11-29T00:30Z",
                   "generationmix":[{"fuel":"wind","perc":50.5},{"fuel":"gas","perc":49.5}]}
                ]}
                """, MediaType.APPLICATION_JSON));

        List<GenerationInterval> slots = client.getGeneration(FROM, TO);

        assertThat(slots).hasSize(2);
        assertThat(slots.get(0).from()).isEqualTo(Instant.parse("2026-11-29T00:00:00Z"));
        assertThat(slots.get(0).to()).isEqualTo(Instant.parse("2026-11-29T00:30:00Z"));
        assertThat(slots.get(0).mix()).containsEntry("wind", 50.5).containsEntry("gas", 49.5);
        assertThat(slots.get(1).from()).isEqualTo(Instant.parse("2026-11-29T00:30:00Z"));
        server.verify();
    }

    @Test
    void skipsMalformedSlots() {
        server.expect(requestTo(URL)).andRespond(withSuccess("""
                {"data":[
                  {"from":"not-a-date","to":"2026-11-29T00:30Z","generationmix":[]},
                  {"from":"2026-11-29T00:30Z","to":"2026-11-29T01:00Z"},
                  {"from":"2026-11-29T00:30Z","to":"2026-11-29T01:00Z",
                   "generationmix":[{"fuel":"solar","perc":null},{"fuel":"Nuclear","perc":20}]}
                ]}
                """, MediaType.APPLICATION_JSON));

        List<GenerationInterval> slots = client.getGeneration(FROM, TO);

        assertThat(slots).singleElement()
                .satisfies(slot -> assertThat(slot.mix()).containsOnlyKeys("nuclear"));
    }

    @Test
    void wrapsServerErrors() {
        server.expect(requestTo(URL)).andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE));

        assertThatThrownBy(() -> client.getGeneration(FROM, TO))
                .isInstanceOf(EnergyDataUnavailableException.class);
    }

    @Test
    void treatsMissingDataAsUnavailable() {
        server.expect(requestTo(URL)).andRespond(withSuccess("{}", MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> client.getGeneration(FROM, TO))
                .isInstanceOf(EnergyDataUnavailableException.class);
    }
}

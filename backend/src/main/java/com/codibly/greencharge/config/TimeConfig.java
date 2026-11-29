package com.codibly.greencharge.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.ZoneId;

@Configuration
public class TimeConfig {

    /**
     * Injected wherever "now" matters, so tests can use a fixed clock.
     */
    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }

    /**
     * Zone used to decide where "today", "tomorrow" etc. start. The energy data is for Great Britain,
     * so days follow UK local time (including the DST switch).
     */
    @Bean
    public ZoneId businessZone(@Value("${app.time-zone:Europe/London}") String zone) {
        return ZoneId.of(zone);
    }
}

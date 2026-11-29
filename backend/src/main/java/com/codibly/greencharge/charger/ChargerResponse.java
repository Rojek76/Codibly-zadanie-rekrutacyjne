package com.codibly.greencharge.charger;

import java.math.BigDecimal;

public record ChargerResponse(
        Long id,
        String code,
        String name,
        String location,
        BigDecimal powerKw,
        String connectorType
) {

    static ChargerResponse from(Charger charger) {
        return new ChargerResponse(charger.getId(), charger.getCode(), charger.getName(),
                charger.getLocation(), charger.getPowerKw(), charger.getConnectorType());
    }
}

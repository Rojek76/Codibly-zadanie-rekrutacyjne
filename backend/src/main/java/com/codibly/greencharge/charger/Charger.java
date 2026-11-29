package com.codibly.greencharge.charger;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "charger")
public class Charger {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 200)
    private String location;

    @Column(name = "power_kw", nullable = false, precision = 5, scale = 1)
    private BigDecimal powerKw;

    @Column(name = "connector_type", nullable = false, length = 30)
    private String connectorType;

    protected Charger() {
        // for JPA
    }

    public Charger(String code, String name, String location, BigDecimal powerKw, String connectorType) {
        this.code = code;
        this.name = name;
        this.location = location;
        this.powerKw = powerKw;
        this.connectorType = connectorType;
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public String getLocation() {
        return location;
    }

    public BigDecimal getPowerKw() {
        return powerKw;
    }

    public String getConnectorType() {
        return connectorType;
    }
}

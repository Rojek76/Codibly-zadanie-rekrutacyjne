-- Sample chargers (the energy mix data is for Great Britain, so the chargers are there too)
INSERT INTO charger (code, name, location, power_kw, connector_type)
VALUES ('LDN-01', 'King''s Cross Hub', 'Goods Way, London N1C 4UR', 150.0, 'CCS2'),
       ('MAN-01', 'Piccadilly Fast Charge', 'Ducie St, Manchester M1 2JW', 50.0, 'CCS2'),
       ('EDI-01', 'Leith Docks', 'Ocean Dr, Edinburgh EH6 6JJ', 22.0, 'Type 2'),
       ('BRS-01', 'Temple Meads', 'Station Approach, Bristol BS1 6QF', 7.4, 'Type 2');

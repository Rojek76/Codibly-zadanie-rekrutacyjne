-- needed for the EXCLUDE constraint below (equality on bigint + range overlap in one GiST index)
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE charger
(
    id             BIGSERIAL PRIMARY KEY,
    code           VARCHAR(20)   NOT NULL UNIQUE,
    name           VARCHAR(100)  NOT NULL,
    location       VARCHAR(200)  NOT NULL,
    power_kw       NUMERIC(5, 1) NOT NULL CHECK (power_kw > 0),
    connector_type VARCHAR(30)   NOT NULL
);

CREATE TABLE reservation
(
    id           BIGSERIAL PRIMARY KEY,
    charger_id   BIGINT      NOT NULL REFERENCES charger (id),
    user_id      VARCHAR(64) NOT NULL,
    start_time   TIMESTAMPTZ NOT NULL,
    end_time     TIMESTAMPTZ NOT NULL,
    status       VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    cancelled_at TIMESTAMPTZ,

    CONSTRAINT reservation_time_order CHECK (end_time > start_time),
    CONSTRAINT reservation_status CHECK (status IN ('ACTIVE', 'CANCELLED')),
    -- Last line of defence against double booking: the service checks for overlaps too,
    -- but two parallel requests could both pass that check. Cancelled bookings free the slot.
    CONSTRAINT reservation_no_overlap EXCLUDE USING gist (
        charger_id WITH =,
        tstzrange(start_time, end_time, '[)') WITH &&
    ) WHERE (status = 'ACTIVE')
);

CREATE INDEX reservation_user_idx ON reservation (user_id, start_time);

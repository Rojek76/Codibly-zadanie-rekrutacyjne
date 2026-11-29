package com.codibly.greencharge.reservation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    /**
     * Two time ranges [s1, e1) and [s2, e2) overlap when s1 < e2 and s2 < e1.
     * Back-to-back bookings (one ends exactly when the next starts) do not overlap.
     */
    @Query("""
            select count(r) > 0 from Reservation r
            where r.charger.id = :chargerId
              and r.status = com.codibly.greencharge.reservation.ReservationStatus.ACTIVE
              and r.startTime < :end
              and r.endTime > :start
            """)
    boolean existsOverlapping(@Param("chargerId") Long chargerId,
                              @Param("start") Instant start,
                              @Param("end") Instant end);

    @Query("""
            select r from Reservation r join fetch r.charger
            where r.userId = :userId
              and r.status = com.codibly.greencharge.reservation.ReservationStatus.ACTIVE
            order by r.startTime
            """)
    List<Reservation> findActiveByUser(@Param("userId") String userId);

    @Query("""
            select r from Reservation r join fetch r.charger
            where r.status = com.codibly.greencharge.reservation.ReservationStatus.ACTIVE
              and r.startTime < :to
              and r.endTime > :from
            order by r.startTime
            """)
    List<Reservation> findActiveBetween(@Param("from") Instant from, @Param("to") Instant to);

    @Query("select r from Reservation r join fetch r.charger where r.id = :id and r.userId = :userId")
    Optional<Reservation> findByIdAndUserId(@Param("id") Long id, @Param("userId") String userId);
}

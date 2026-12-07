package com.eliascardona.books_sample.api.repository;

import com.eliascardona.books_sample.api.entity.Vehicle;
import com.eliascardona.books_sample.api.entity.VehicleStatus;
import com.eliascardona.books_sample.api.entity.RentalStatus;
import jakarta.persistence.LockModeType;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface VehicleRepository extends JpaRepository<Vehicle, UUID> {

    List<Vehicle> findAllByOrderByDailyRateAsc();

    @Query("select distinct v.location from Vehicle v where v.status = :status order by v.location")
    List<String> findLocationsByStatus(@Param("status") VehicleStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from Vehicle v where v.id = :id")
    Optional<Vehicle> findByIdForUpdate(@Param("id") UUID id);

    @Query("""
            select v from Vehicle v
            where v.status = :status
              and v.location = :location
              and not exists (
                  select r.id from Rental r
                  where r.vehicle = v
                    and r.status = :confirmedStatus
                    and r.pickupAt < :returnAt
                    and r.returnAt > :pickupAt
              )
            order by v.dailyRate asc
            """)
    List<Vehicle> findAvailableForPeriod(
            @Param("status") VehicleStatus status,
            @Param("confirmedStatus") RentalStatus confirmedStatus,
            @Param("location") String location,
            @Param("pickupAt") LocalDateTime pickupAt,
            @Param("returnAt") LocalDateTime returnAt);
}

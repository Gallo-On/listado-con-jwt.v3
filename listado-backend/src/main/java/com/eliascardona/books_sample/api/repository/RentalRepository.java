package com.eliascardona.books_sample.api.repository;

import com.eliascardona.books_sample.api.entity.Rental;
import com.eliascardona.books_sample.api.entity.RentalStatus;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RentalRepository extends JpaRepository<Rental, UUID> {

    @EntityGraph(attributePaths = "vehicle")
    List<Rental> findAllByOrderByCreatedAtDesc();

    boolean existsByVehicle_IdAndStatusAndPickupAtLessThanAndReturnAtGreaterThan(
            UUID vehicleId,
            RentalStatus status,
            LocalDateTime returnAt,
            LocalDateTime pickupAt);
}

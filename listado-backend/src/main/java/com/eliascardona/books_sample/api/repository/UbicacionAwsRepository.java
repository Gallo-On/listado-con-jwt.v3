package com.eliascardona.books_sample.api.repository;

import com.eliascardona.books_sample.api.entity.UbicacionAmazonLocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface UbicacionAwsRepository extends JpaRepository<UbicacionAmazonLocation, UUID> {
    List<UbicacionAmazonLocation> findAllByOrderByUpdatedAtDesc();
}

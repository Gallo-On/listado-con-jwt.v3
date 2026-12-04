package com.eliascardona.books_sample.api.repository;

import com.eliascardona.books_sample.api.entity.RegistroParada;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RegistroParadaRepository extends JpaRepository<RegistroParada, UUID> {
    List<RegistroParada> findAllByOrderByCreatedAtDesc();
}

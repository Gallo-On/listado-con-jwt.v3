package com.eliascardona.books_sample.api.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@Entity
@Table(name = "registro_paradas")
public class RegistroParada {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(nullable = false)
    private UUID id;

    @Column(name = "id_vehiculo", nullable = false)
    private String idVehiculo;

    @Column(name = "coordenadas", nullable = false)
    private String coordenadas;

    @Column(name = "descripcion")
    private String descripcion;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = OffsetDateTime.now();
    }
}

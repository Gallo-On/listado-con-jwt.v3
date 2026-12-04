package com.eliascardona.books_sample.api.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Pequena tabla en el backend para registrar y enviar coordenadas de vehiculos
 * hacia Amazon Location Service (Tracker).
 */
@Getter
@Setter
@Entity
@Table(name = "aws_location_ubicaciones")
public class UbicacionAmazonLocation {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(nullable = false)
    private UUID id;

    @Column(name = "id_vehiculo", nullable = false)
    private String idVehiculo;

    @Column(name = "coordenadas", nullable = false)
    private String coordenadas;

    @Column(name = "latitud", nullable = false)
    private double latitud;

    @Column(name = "longitud", nullable = false)
    private double longitud;

    @Column(name = "tracker_name", nullable = false)
    private String trackerName;

    @Column(name = "estado_envio", nullable = false)
    private String estadoEnvio;

    @Column(name = "detalle_respuesta")
    private String detalleRespuesta;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = OffsetDateTime.now();
    }
}

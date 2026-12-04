package com.eliascardona.books_sample.api.service;

import com.eliascardona.books_sample.api.command.EnviarCoordenadasAwsCommand;
import com.eliascardona.books_sample.api.dto.MapaConfigDto;
import com.eliascardona.books_sample.api.dto.UbicacionAwsDto;
import com.eliascardona.books_sample.api.entity.UbicacionAmazonLocation;
import com.eliascardona.books_sample.api.repository.UbicacionAwsRepository;
import com.eliascardona.books_sample.core.aws.AwsProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.services.location.LocationClient;
import software.amazon.awssdk.services.location.model.BatchUpdateDevicePositionRequest;
import software.amazon.awssdk.services.location.model.BatchUpdateDevicePositionResponse;
import software.amazon.awssdk.services.location.model.DevicePositionUpdate;

import java.time.Instant;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AmazonLocationService {

    private final AwsProperties awsProperties;
    private final LocationClient locationClient;
    private final UbicacionAwsRepository ubicacionAwsRepository;

    public MapaConfigDto getMapaConfig() {
        AwsProperties.Location loc = awsProperties.getLocation();
        String styleUrl = "";
        if (loc.getApiKey() != null && !loc.getApiKey().isBlank()) {
            styleUrl = String.format(
                    "https://maps.geo.%s.amazonaws.com/maps/v0/maps/%s/style-descriptor?key=%s",
                    awsProperties.getRegion(),
                    loc.getMapName(),
                    loc.getApiKey().trim()
            );
        }

        return new MapaConfigDto(
                awsProperties.getRegion(),
                loc.getMapName(),
                loc.getTrackerName(),
                awsProperties.getS3().getBucketName(),
                awsProperties.getHosting().getService(),
                loc.isEnabled(),
                styleUrl,
                loc.getDefaultLat(),
                loc.getDefaultLng(),
                loc.getDefaultZoom()
        );
    }

    public UbicacionAwsDto enviarCoordenadas(EnviarCoordenadasAwsCommand command) {
        if (command.idVehiculo() == null || command.idVehiculo().isBlank()) {
            throw new IllegalArgumentException("El id_vehiculo es obligatorio");
        }

        double[] coords = CoordenadaUtils.parseLatLng(command.coordenadas());
        double latitud = coords[0];
        double longitud = coords[1];
        String idVehiculo = command.idVehiculo().trim();
        String trackerName = awsProperties.getLocation().getTrackerName();

        UbicacionAmazonLocation registro = new UbicacionAmazonLocation();
        registro.setIdVehiculo(idVehiculo);
        registro.setCoordenadas(CoordenadaUtils.normalize(latitud, longitud));
        registro.setLatitud(latitud);
        registro.setLongitud(longitud);
        registro.setTrackerName(trackerName);

        if (awsProperties.getLocation().isEnabled()) {
            try {
                // Amazon Location Service espera el orden [longitud, latitud]
                DevicePositionUpdate update = DevicePositionUpdate.builder()
                        .deviceId(idVehiculo)
                        .sampleTime(Instant.now())
                        .position(List.of(longitud, latitud))
                        .build();

                BatchUpdateDevicePositionRequest request = BatchUpdateDevicePositionRequest.builder()
                        .trackerName(trackerName)
                        .updates(update)
                        .build();

                BatchUpdateDevicePositionResponse response = locationClient.batchUpdateDevicePosition(request);
                if (response.errors() != null && !response.errors().isEmpty()) {
                    registro.setEstadoEnvio("ERROR_AWS");
                    registro.setDetalleRespuesta(response.errors().get(0).error().message());
                } else {
                    registro.setEstadoEnvio("ENVIADO_AWS");
                    registro.setDetalleRespuesta("Posicion actualizada en tracker " + trackerName);
                }
            } catch (Exception e) {
                log.warn("No se pudo enviar posicion a Amazon Location Service: {}", e.getMessage());
                registro.setEstadoEnvio("ERROR_AWS");
                registro.setDetalleRespuesta(e.getMessage());
            }
        } else {
            registro.setEstadoEnvio("SIMULADO_LOCAL");
            registro.setDetalleRespuesta("Modo local: listo para enviar [lng=" + longitud + ", lat=" + latitud + "] a " + trackerName);
        }

        UbicacionAmazonLocation saved = ubicacionAwsRepository.saveAndFlush(registro);
        return toDto(saved);
    }

    public List<UbicacionAwsDto> listarUbicaciones() {
        return ubicacionAwsRepository.findAllByOrderByUpdatedAtDesc()
                .stream()
                .map(this::toDto)
                .toList();
    }

    private UbicacionAwsDto toDto(UbicacionAmazonLocation entity) {
        return new UbicacionAwsDto(
                entity.getId(),
                entity.getIdVehiculo(),
                entity.getCoordenadas(),
                entity.getLatitud(),
                entity.getLongitud(),
                entity.getTrackerName(),
                entity.getEstadoEnvio(),
                entity.getDetalleRespuesta(),
                entity.getUpdatedAt()
        );
    }
}

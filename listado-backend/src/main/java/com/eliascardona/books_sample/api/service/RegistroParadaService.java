package com.eliascardona.books_sample.api.service;

import com.eliascardona.books_sample.api.command.CreateRegistroParadaCommand;
import com.eliascardona.books_sample.api.dto.RegistroParadaDto;
import com.eliascardona.books_sample.api.entity.RegistroParada;
import com.eliascardona.books_sample.api.repository.RegistroParadaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RegistroParadaService {

    private final RegistroParadaRepository registroParadaRepository;

    public RegistroParadaDto crearParada(CreateRegistroParadaCommand command) {
        if (command.idVehiculo() == null || command.idVehiculo().isBlank()) {
            throw new IllegalArgumentException("El id_vehiculo es obligatorio");
        }

        double[] coords = CoordenadaUtils.parseLatLng(command.coordenadas());

        RegistroParada parada = new RegistroParada();
        parada.setIdVehiculo(command.idVehiculo().trim());
        parada.setCoordenadas(CoordenadaUtils.normalize(coords[0], coords[1]));
        parada.setDescripcion(command.descripcion() != null ? command.descripcion().trim() : null);

        RegistroParada saved = registroParadaRepository.saveAndFlush(parada);
        return toDto(saved, coords[0], coords[1]);
    }

    public List<RegistroParadaDto> listarParadas() {
        return registroParadaRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(parada -> {
                    double[] coords = CoordenadaUtils.parseLatLng(parada.getCoordenadas());
                    return toDto(parada, coords[0], coords[1]);
                })
                .toList();
    }

    private RegistroParadaDto toDto(RegistroParada parada, double lat, double lng) {
        return new RegistroParadaDto(
                parada.getId(),
                parada.getIdVehiculo(),
                parada.getCoordenadas(),
                lat,
                lng,
                parada.getDescripcion(),
                parada.getCreatedAt()
        );
    }
}

package com.eliascardona.books_sample.api.controller;

import com.eliascardona.books_sample.api.command.CreateRegistroParadaCommand;
import com.eliascardona.books_sample.api.command.EnviarCoordenadasAwsCommand;
import com.eliascardona.books_sample.api.dto.MapaConfigDto;
import com.eliascardona.books_sample.api.dto.RegistroParadaDto;
import com.eliascardona.books_sample.api.dto.UbicacionAwsDto;
import com.eliascardona.books_sample.api.service.AmazonLocationService;
import com.eliascardona.books_sample.api.service.RegistroParadaService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mapas")
@RequiredArgsConstructor
public class MapaDinamicoController {

    private final RegistroParadaService registroParadaService;
    private final AmazonLocationService amazonLocationService;

    @GetMapping("/config")
    public ResponseEntity<MapaConfigDto> getConfig() {
        return ResponseEntity.ok(amazonLocationService.getMapaConfig());
    }

    @GetMapping("/paradas")
    public ResponseEntity<List<RegistroParadaDto>> listarParadas() {
        return ResponseEntity.ok(registroParadaService.listarParadas());
    }

    @PostMapping("/paradas")
    public ResponseEntity<?> crearParada(@Validated @RequestBody CreateRegistroParadaCommand command) {
        try {
            RegistroParadaDto created = registroParadaService.crearParada(command);
            return ResponseEntity.ok(created);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(400).body(e.getMessage());
        }
    }

    @GetMapping("/aws-ubicaciones")
    public ResponseEntity<List<UbicacionAwsDto>> listarUbicacionesAws() {
        return ResponseEntity.ok(amazonLocationService.listarUbicaciones());
    }

    @PostMapping("/aws-ubicaciones/enviar")
    public ResponseEntity<?> enviarCoordenadasAws(@Validated @RequestBody EnviarCoordenadasAwsCommand command) {
        try {
            UbicacionAwsDto sent = amazonLocationService.enviarCoordenadas(command);
            return ResponseEntity.ok(sent);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(400).body(e.getMessage());
        }
    }
}

package com.eliascardona.books_sample.api.controller;

import com.eliascardona.books_sample.api.dto.VehicleDto;
import com.eliascardona.books_sample.api.service.VehicleService;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vehicles")
public class VehicleController {

    private final VehicleService vehicleService;

    public VehicleController(VehicleService vehicleService) {
        this.vehicleService = vehicleService;
    }

    @GetMapping
    public ResponseEntity<List<VehicleDto>> findAll() {
        return ResponseEntity.ok(vehicleService.findAll());
    }

    @GetMapping("/locations")
    public ResponseEntity<List<String>> findLocations() {
        return ResponseEntity.ok(vehicleService.findLocations());
    }

    @GetMapping("/available")
    public ResponseEntity<List<VehicleDto>> findAvailable(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime pickupAt,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime returnAt,
            @RequestParam String location) {
        return ResponseEntity.ok(vehicleService.findAvailable(pickupAt, returnAt, location));
    }
}

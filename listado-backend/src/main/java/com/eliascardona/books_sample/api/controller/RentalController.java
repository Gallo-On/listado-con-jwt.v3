package com.eliascardona.books_sample.api.controller;

import com.eliascardona.books_sample.api.command.CreateRentalCommand;
import com.eliascardona.books_sample.api.dto.AdminRentalDto;
import com.eliascardona.books_sample.api.dto.RentalCreatedDto;
import com.eliascardona.books_sample.api.service.RentalService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/rentals")
public class RentalController {

    private final RentalService rentalService;

    public RentalController(RentalService rentalService) {
        this.rentalService = rentalService;
    }

    @GetMapping("/admin")
    public ResponseEntity<List<AdminRentalDto>> findAllForAdmin() {
        return ResponseEntity.ok(rentalService.findAllForAdmin());
    }

    @PostMapping
    public ResponseEntity<RentalCreatedDto> create(@Valid @RequestBody CreateRentalCommand command) {
        return ResponseEntity.status(201).body(rentalService.create(command));
    }
}

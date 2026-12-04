package com.eliascardona.books_sample.api.dto;

public record MapaConfigDto(
    String region,
    String mapName,
    String trackerName,
    String s3BucketName,
    String hostingService,
    boolean awsLocationEnabled,
    String styleUrl,
    double defaultLat,
    double defaultLng,
    int defaultZoom
) {}

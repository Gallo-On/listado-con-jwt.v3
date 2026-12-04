package com.eliascardona.books_sample.core.aws;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Configuracion inicial de servicios AWS (Hosting EC2/Lightsail, S3 y Amazon Location Service).
 */
@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "aws")
public class AwsProperties {

    private String region = "us-east-1";
    private String accessKey = "";
    private String secretKey = "";

    private final Hosting hosting = new Hosting();
    private final S3 s3 = new S3();
    private final Location location = new Location();

    @Getter
    @Setter
    public static class Hosting {
        /** Referencia del servicio de despliegue: EC2 o Amazon Lightsail */
        private String service = "EC2 / Lightsail";
    }

    @Getter
    @Setter
    public static class S3 {
        /** Bucket para almacenar imagenes de vehiculos */
        private String bucketName = "complane-renta-autos-imagenes";
        private boolean enabled = false;
    }

    @Getter
    @Setter
    public static class Location {
        /** Activar envio real a Amazon Location Service (en false opera en modo simulado local) */
        private boolean enabled = false;
        private String mapName = "complane-aguascalientes-map";
        private String trackerName = "complane-vehiculos-tracker";
        private String apiKey = "";
        /** Coordenadas iniciales: Aguascalientes, Ags. */
        private double defaultLat = 21.8853;
        private double defaultLng = -102.2916;
        private int defaultZoom = 13;
    }
}

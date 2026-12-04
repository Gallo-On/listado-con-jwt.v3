import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { Map as MapLibreMap, Marker } from 'maplibre-gl';
import { apiClient } from '~/lib/infrastructure/api/client';

type MapaConfig = {
  region: string;
  mapName: string;
  trackerName: string;
  awsLocationEnabled: boolean;
  styleUrl: string;
  defaultLat: number;
  defaultLng: number;
  defaultZoom: number;
};

type RegistroParada = {
  id: string;
  idVehiculo: string;
  coordenadas: string;
  latitud: number;
  longitud: number;
  descripcion: string | null;
  createdAt: string;
};

type UbicacionVehiculo = {
  id: string;
  idVehiculo: string;
  coordenadas: string;
  latitud: number;
  longitud: number;
  estadoEnvio: string;
  updatedAt: string;
};

type MapaData = {
  config: MapaConfig;
  paradas: RegistroParada[];
  ubicaciones: UbicacionVehiculo[];
};

const fallbackMapStyle = {
  version: 8 as const,
  sources: {
    openstreetmap: {
      type: 'raster' as const,
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    },
  },
  layers: [
    {
      id: 'openstreetmap',
      type: 'raster' as const,
      source: 'openstreetmap',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

async function getMapaData(): Promise<MapaData> {
  const [config, paradas, ubicaciones] = await Promise.all([
    apiClient.get<MapaConfig>('/mapas/config'),
    apiClient.get<RegistroParada[]>('/mapas/paradas'),
    apiClient.get<UbicacionVehiculo[]>('/mapas/aws-ubicaciones'),
  ]);

  return { config, paradas, ubicaciones };
}

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = error.data;
    if (typeof data === 'string') return data;
  }

  return error instanceof Error
    ? error.message
    : 'Ocurrió un error al comunicarse con el servidor.';
}

function VehicleMap({
  data,
  onMapError,
}: {
  data: MapaData;
  onMapError: (message: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: MapLibreMap | undefined;
    let markers: Marker[] = [];
    let active = true;

    async function initializeMap() {
      try {
        const maplibre = await import('maplibre-gl');
        if (!active || !containerRef.current) return;

        const initializedMap = new maplibre.Map({
          container: containerRef.current,
          style: data.config.styleUrl.trim() || fallbackMapStyle,
          center: [data.config.defaultLng, data.config.defaultLat],
          zoom: data.config.defaultZoom,
        });
        map = initializedMap;
        initializedMap.addControl(new maplibre.NavigationControl(), 'top-right');
        initializedMap.on('error', (event) => {
          onMapError(event.error.message);
        });

        const latestByVehicle = new Map<string, UbicacionVehiculo>();
        for (const location of data.ubicaciones) {
          const current = latestByVehicle.get(location.idVehiculo);
          if (
            !current ||
            new Date(location.updatedAt).getTime() >
              new Date(current.updatedAt).getTime()
          ) {
            latestByVehicle.set(location.idVehiculo, location);
          }
        }

        const bounds = new maplibre.LngLatBounds();
        let markerCount = 0;

        const addMarker = (
          latitud: number,
          longitud: number,
          label: string,
          isVehicle: boolean
        ) => {
          const element = document.createElement('button');
          element.type = 'button';
          element.className = isVehicle
            ? 'vehicle-map-marker vehicle-map-marker--vehicle'
            : 'vehicle-map-marker vehicle-map-marker--stop';
          element.textContent = isVehicle ? '🚗' : 'P';
          element.setAttribute('aria-label', label);

          const popupContent = document.createElement('div');
          popupContent.textContent = label;
          const marker = new maplibre.Marker({
            element,
            anchor: 'bottom',
          })
            .setLngLat([longitud, latitud])
            .setPopup(new maplibre.Popup({ offset: 24 }).setDOMContent(popupContent))
            .addTo(initializedMap);

          markers.push(marker);
          bounds.extend([longitud, latitud]);
          markerCount += 1;
        };

        for (const location of latestByVehicle.values()) {
          addMarker(
            location.latitud,
            location.longitud,
            `Vehículo ${location.idVehiculo}`,
            true
          );
        }

        for (const stop of data.paradas) {
          addMarker(
            stop.latitud,
            stop.longitud,
            stop.descripcion
              ? `Parada de ${stop.idVehiculo}: ${stop.descripcion}`
              : `Parada de ${stop.idVehiculo}`,
            false
          );
        }

        if (markerCount > 0) {
          initializedMap.fitBounds(bounds, { padding: 48, maxZoom: 15 });
        }
      } catch (error) {
        onMapError(getErrorMessage(error));
      }
    }

    void initializeMap();

    return () => {
      active = false;
      markers.forEach((marker) => marker.remove());
      map?.remove();
    };
  }, [data, onMapError]);

  return <div ref={containerRef} className="h-[460px] w-full" aria-label="Mapa de vehículos y paradas" />;
}

export function meta() {
  return [
    { title: 'Mapa de vehículos | COMPLAN-E' },
    {
      name: 'description',
      content: 'Ubicación de vehículos y registro de paradas.',
    },
  ];
}

export default function MapasRoute() {
  const [data, setData] = useState<MapaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [idVehiculo, setIdVehiculo] = useState('');
  const [latitud, setLatitud] = useState('');
  const [longitud, setLongitud] = useState('');
  const [descripcion, setDescripcion] = useState('');

  useEffect(() => {
    let active = true;
    getMapaData()
      .then((mapaData) => {
        if (!active) return;
        setData(mapaData);
        setLatitud(String(mapaData.config.defaultLat));
        setLongitud(String(mapaData.config.defaultLng));
      })
      .catch((requestError: unknown) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function refreshData() {
    setError(null);
    try {
      setData(await getMapaData());
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    const coordenadas = `${latitud.trim()},${longitud.trim()}`;
    let paradaRegistrada = false;

    try {
      await apiClient.post<RegistroParada>('/mapas/paradas', {
        idVehiculo: idVehiculo.trim(),
        coordenadas,
        descripcion: descripcion.trim() || null,
      });
      paradaRegistrada = true;

      const ubicacion = await apiClient.post<UbicacionVehiculo>(
        '/mapas/aws-ubicaciones/enviar',
        {
          idVehiculo: idVehiculo.trim(),
          coordenadas,
        }
      );

      setNotice(
        `Parada registrada. Ubicación: ${ubicacion.estadoEnvio.replaceAll('_', ' ')}.`
      );
      setIdVehiculo('');
      setDescripcion('');
    } catch (requestError) {
      setError(
        paradaRegistrada
          ? `La parada se guardó, pero no se pudo enviar la ubicación: ${getErrorMessage(requestError)}`
          : getErrorMessage(requestError)
      );
    } finally {
      await refreshData();
      setSaving(false);
    }
  }

  const onMapError = useCallback(
    (message: string) => setMapError(message),
    []
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 py-10 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Mapa de vehículos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ubicaciones actuales y registro de paradas.
          </p>
        </div>
        {data && (
          <span className="rounded-full bg-secondary px-3 py-1 text-sm">
            {data.config.awsLocationEnabled
              ? 'Amazon Location activo'
              : 'Modo simulado local'}
          </span>
        )}
      </header>

      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-md border border-green-600/30 p-3 text-sm text-green-700">
          {notice}
        </p>
      )}

      {loading ? (
        <p className="py-12 text-center text-muted-foreground">Cargando mapa y paradas...</p>
      ) : data ? (
        <>
          <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
              <div className="flex flex-wrap gap-4 text-sm">
                <span><span className="mr-2 inline-block">🚗</span>Vehículo</span>
                <span><span className="mr-2 inline-block rounded-full bg-orange-500 px-2 text-white">P</span>Parada</span>
              </div>
              <button
                type="button"
                onClick={() => void refreshData()}
                className="rounded-md border px-3 py-2 text-sm hover:bg-accent"
              >
                Actualizar ubicaciones
              </button>
            </div>
            <VehicleMap data={data} onMapError={onMapError} />
            {mapError && (
              <p role="alert" className="border-t p-3 text-sm text-destructive">
                No se pudo cargar correctamente el mapa: {mapError}
              </p>
            )}
          </section>

          <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-xl border bg-card p-5 shadow-sm"
            >
              <div>
                <h2 className="text-xl font-semibold">Registrar parada</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Las coordenadas usan el formato latitud y longitud.
                </p>
              </div>
              <label className="block space-y-1 text-sm font-medium">
                ID del vehículo
                <input
                  required
                  value={idVehiculo}
                  onChange={(event) => setIdVehiculo(event.target.value)}
                  className="w-full rounded-md border bg-background px-3 py-2 font-normal"
                  placeholder="Ej. auto-001"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-sm font-medium">
                  Latitud
                  <input
                    required
                    type="number"
                    min="-90"
                    max="90"
                    step="any"
                    value={latitud}
                    onChange={(event) => setLatitud(event.target.value)}
                    className="w-full rounded-md border bg-background px-3 py-2 font-normal"
                  />
                </label>
                <label className="block space-y-1 text-sm font-medium">
                  Longitud
                  <input
                    required
                    type="number"
                    min="-180"
                    max="180"
                    step="any"
                    value={longitud}
                    onChange={(event) => setLongitud(event.target.value)}
                    className="w-full rounded-md border bg-background px-3 py-2 font-normal"
                  />
                </label>
              </div>
              <label className="block space-y-1 text-sm font-medium">
                Descripción (opcional)
                <input
                  value={descripcion}
                  onChange={(event) => setDescripcion(event.target.value)}
                  className="w-full rounded-md border bg-background px-3 py-2 font-normal"
                  placeholder="Ej. Estacionamiento centro"
                />
              </label>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                {saving ? 'Guardando...' : 'Guardar parada y ubicación'}
              </button>
            </form>

            <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
              <div className="border-b p-5">
                <h2 className="text-xl font-semibold">Paradas registradas</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {data.paradas.length} registro(s)
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 font-medium">Vehículo</th>
                      <th className="px-4 py-3 font-medium">Coordenadas</th>
                      <th className="px-4 py-3 font-medium">Descripción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.paradas.map((parada) => (
                      <tr key={parada.id} className="border-t">
                        <td className="px-4 py-3">{parada.idVehiculo}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {parada.coordenadas}
                        </td>
                        <td className="px-4 py-3">{parada.descripcion || '—'}</td>
                      </tr>
                    ))}
                    {data.paradas.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-4 py-8 text-center text-muted-foreground"
                        >
                          Aún no hay paradas registradas.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </section>
        </>
      ) : (
        <p className="py-12 text-center text-muted-foreground">
          No fue posible cargar el mapa. Verifica que el backend esté disponible.
        </p>
      )}
    </div>
  );
}

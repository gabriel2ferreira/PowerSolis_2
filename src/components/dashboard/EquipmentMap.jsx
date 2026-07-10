import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { GoogleMap, useJsApiLoader, Marker, InfoWindow, MarkerClusterer } from '@react-google-maps/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPin, AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const containerStyle = {
  width: '100%',
  height: '100%',
  minHeight: '400px',
  borderRadius: '0.5rem'
};

const defaultCenter = {
  lat: -14.2350,
  lng: -51.9253
};

const TYPE_COLORS = {
  'Transformador': '#3b82f6',
  'Disjuntor': '#10b981',
  'Chave': '#f59e0b',
  'Unknown': '#6b7280'
};

const EquipmentMap = ({ locations = [], loading = false, error = null }) => {
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  });

  const [map, setMap] = useState(null);
  const [selectedType, setSelectedType] = useState('all');
  const [activeMarker, setActiveMarker] = useState(null);

  const onLoad = useCallback(function callback(mapInstance) {
    setMap(mapInstance);
  }, []);

  const onUnmount = useCallback(function callback() {
    setMap(null);
  }, []);

  const types = useMemo(() => {
    const uniqueTypes = new Set(locations.map(loc => loc.equipment_types?.name || 'Unknown'));
    return ['all', ...Array.from(uniqueTypes)];
  }, [locations]);

  const filteredLocations = useMemo(() => {
    return locations.filter(loc => 
      (selectedType === 'all' || (loc.equipment_types?.name || 'Unknown') === selectedType) &&
      loc.latitude !== null && 
      loc.longitude !== null
    );
  }, [locations, selectedType]);

  const missingCoordinatesCount = locations.length - filteredLocations.length;

  useEffect(() => {
    if (map && filteredLocations.length > 0) {
      const bounds = new window.google.maps.LatLngBounds();
      let hasValidCoords = false;
      filteredLocations.forEach(loc => {
        if (loc.latitude && loc.longitude && !isNaN(loc.latitude) && !isNaN(loc.longitude)) {
          bounds.extend({ lat: parseFloat(loc.latitude), lng: parseFloat(loc.longitude) });
          hasValidCoords = true;
        }
      });
      if (hasValidCoords) {
        map.fitBounds(bounds);
      }
    }
  }, [map, filteredLocations]);

  if (loadError) return <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Erro</AlertTitle><AlertDescription>Falha ao carregar o Google Maps: {loadError.message}</AlertDescription></Alert>;
  if (!isLoaded || loading) return <Card className="h-full"><CardContent className="h-full min-h-[400px] flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></CardContent></Card>;

  return (
    <Card className="w-full h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <MapPin className="w-5 h-5 text-primary" />
          Mapa de Equipamentos
        </CardTitle>
        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filtrar por tipo" />
          </SelectTrigger>
          <SelectContent>
            {types.map(type => (
              <SelectItem key={type} value={type}>
                {type === 'all' ? 'Todos os Tipos' : type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="flex-1 relative p-0 overflow-hidden min-h-[400px]">
        {missingCoordinatesCount > 0 && (
          <div className="absolute top-2 left-2 z-10 bg-yellow-100 dark:bg-yellow-900/50 text-yellow-800 dark:text-yellow-200 text-xs px-3 py-1 rounded shadow-sm flex items-center gap-1 border border-yellow-200 dark:border-yellow-800">
            <AlertCircle className="w-3 h-3" />
            {missingCoordinatesCount} equipamento(s) sem coordenadas
          </div>
        )}
        <GoogleMap
          mapContainerStyle={containerStyle}
          center={defaultCenter}
          zoom={4}
          onLoad={onLoad}
          onUnmount={onUnmount}
          options={{
            disableDefaultUI: false,
            zoomControl: true,
            mapId: "e903f56b7975d9e5" // Optional: Use a dark styled map ID if configured in GCP
          }}
        >
          <MarkerClusterer>
            {(clusterer) =>
              filteredLocations.map((loc) => {
                const typeName = loc.equipment_types?.name || 'Unknown';
                const color = TYPE_COLORS[typeName] || TYPE_COLORS['Unknown'];
                const position = { lat: parseFloat(loc.latitude), lng: parseFloat(loc.longitude) };
                
                if (isNaN(position.lat) || isNaN(position.lng)) return null;

                return (
                  <Marker
                    key={loc.id}
                    position={position}
                    clusterer={clusterer}
                    onClick={() => setActiveMarker(loc)}
                    icon={{
                      path: window.google.maps.SymbolPath.CIRCLE,
                      fillColor: color,
                      fillOpacity: 1,
                      strokeColor: '#ffffff',
                      strokeWeight: 2,
                      scale: 8,
                    }}
                  />
                );
              })
            }
          </MarkerClusterer>

          {activeMarker && (
            <InfoWindow
              position={{ lat: parseFloat(activeMarker.latitude), lng: parseFloat(activeMarker.longitude) }}
              onCloseClick={() => setActiveMarker(null)}
            >
              <div className="text-black p-2 max-w-[250px] min-w-[200px]">
                <h3 className="font-bold mb-1 text-base border-b pb-1">{activeMarker.name}</h3>
                <div className="space-y-1 mt-2">
                  <p className="text-sm"><span className="font-semibold text-gray-700">Tipo:</span> {activeMarker.equipment_types?.name}</p>
                  <p className="text-sm"><span className="font-semibold text-gray-700">Local:</span> {activeMarker.city}, {activeMarker.state}</p>
                  {activeMarker.vida_util !== undefined && (
                    <p className="text-sm">
                      <span className="font-semibold text-gray-700">Vida Útil:</span>{' '}
                      <span className={`font-bold ${activeMarker.vida_util <= 5 ? 'text-red-600' : activeMarker.vida_util <= 30 ? 'text-orange-500' : 'text-green-600'}`}>
                        {activeMarker.vida_util.toFixed(1)}%
                      </span>
                    </p>
                  )}
                </div>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </CardContent>
    </Card>
  );
};

export default EquipmentMap;
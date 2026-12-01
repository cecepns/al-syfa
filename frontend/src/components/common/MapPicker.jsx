import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, LocateFixed } from 'lucide-react';
import toast from 'react-hot-toast';

// Fix default marker icon in Vite/Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function RecenterMap({ lat, lng, zoomTrigger }) {
  const map = useMap();
  useEffect(() => {
    if (!isNaN(lat) && !isNaN(lng)) {
      map.setView([lat, lng], Math.max(map.getZoom(), 17), { animate: true });
    }
  }, [lat, lng, zoomTrigger, map]);
  return null;
}

function MapEventsHandler({ onChange, mapRef }) {
  const map = useMap();
  useEffect(() => {
    mapRef.current = map;
  }, [map, mapRef]);

  useMapEvents({
    click(e) {
      onChange(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6));
    },
  });
  return null;
}

export default function MapPicker({ latitude, longitude, onChange, onUseGps, height = '240px' }) {
  const markerRef = useRef(null);
  const mapRef = useRef(null);
  const [locating, setLocating] = useState(false);
  const [zoomTrigger, setZoomTrigger] = useState(0);

  const parsedLat = parseFloat(latitude);
  const parsedLng = parseFloat(longitude);
  const lat = !isNaN(parsedLat) ? parsedLat : -7.257472;
  const lng = !isNaN(parsedLng) ? parsedLng : 112.752088;

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const pos = marker.getLatLng();
          onChange(pos.lat.toFixed(6), pos.lng.toFixed(6));
        }
      },
    }),
    [onChange]
  );

  const handleCenterHighAccuracyGps = () => {
    if (!navigator.geolocation) {
      if (onUseGps) onUseGps();
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newLat = pos.coords.latitude.toFixed(6);
        const newLng = pos.coords.longitude.toFixed(6);
        onChange(newLat, newLng);
        setZoomTrigger((t) => t + 1);
        setLocating(false);
        toast.success(`Lokasi dipusatkan (akurasi ~${Math.round(pos.coords.accuracy || 10)}m)`);
      },
      () => {
        setLocating(false);
        if (onUseGps) {
          onUseGps();
        } else {
          toast.error('Gagal mengambil GPS akurat. Pastikan izin lokasi aktif.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleCenterPinToMap = () => {
    if (mapRef.current) {
      const center = mapRef.current.getCenter();
      onChange(center.lat.toFixed(6), center.lng.toFixed(6));
      toast.success('Pin dipusatkan ke tengah peta');
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-[10px] text-slate-500">
          Geser marker atau klik peta untuk menyesuaikan titik toko
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCenterPinToMap}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[10px] font-bold transition-colors"
            title="Pusatkan pin marker ke tengah tampilan peta"
          >
            <LocateFixed className="h-3 w-3" />
            <span>Pusatkan Pin</span>
          </button>
          <button
            type="button"
            onClick={handleCenterHighAccuracyGps}
            disabled={locating}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold shadow-sm transition-colors disabled:opacity-50"
            title="Ambil GPS akurasi tinggi & pusatkan peta"
          >
            <Crosshair className={`h-3 w-3 ${locating ? 'animate-spin' : ''}`} />
            <span>{locating ? 'Mencari GPS...' : 'Pusatkan Lokasi'}</span>
          </button>
        </div>
      </div>
      <div className="rounded-xl overflow-hidden border border-slate-200 shadow-inner relative z-0" style={{ height }}>
        <MapContainer
          center={[lat, lng]}
          zoom={17}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <RecenterMap lat={lat} lng={lng} zoomTrigger={zoomTrigger} />
          <MapEventsHandler onChange={onChange} mapRef={mapRef} />
          <Marker
            draggable={true}
            eventHandlers={eventHandlers}
            position={[lat, lng]}
            ref={markerRef}
          />
        </MapContainer>
      </div>
    </div>
  );
}

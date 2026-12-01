import { useEffect, useState } from 'react'
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { Link } from 'react-router-dom'
import { api, LOCATIONS } from './api.js'
import './Map.css'

export default function CampusMap() {
    const [events, setEvents] = useState([])
    const [favorites, setFavorites] = useState([])
    const defaultIcon = new L.Icon.Default();
    const redFavoriteIcon = new L.Icon.Default({ className: 'favorite-pin' });

    useEffect(() => {api('/api/events').then(data => setEvents(data))}, [])
    useEffect(() => {
        api('/api/profile/favorites').then(data => setFavorites(data.favorite_locations ?? []))
    }, [])

    // Add or remove a favorite location.
    async function toggleFavorite(location) {

        const updatedFavorites = favorites.includes(location)
            ? favorites.filter(name => name !== location)
            : [...favorites, location]

        try {
            const data = await api('/api/profile/favorites', {
                method: 'PUT',
                body: {
                    favorite_locations: updatedFavorites
                }
            })

            setFavorites(data.favorite_locations ?? [])
        } catch {
            // ignore errors
        }
    }

    return (
        <div className="map-container">
            <h1>Campus Map</h1>
            <dl>
                <dt>Click a pin to see upcoming games and star your favorite spots.</dt>
            </dl>
            <div className="map-layout">
                <MapContainer
                    center={[34.0722, -118.4470]}
                    zoom={16}
                    scrollWheelZoom={false}
                    style={{ height: '500px' }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {Object.entries(LOCATIONS).map(([name, coords]) => {
                        const count = events.filter((event) => event.location === name && !event.isCancelled).length
                        const isFavorite = favorites.includes(name);
                        const icon = isFavorite ? redFavoriteIcon : defaultIcon;

                        return (
                            <Marker key={name} position={coords} icon={icon}>
                                <Popup>
                                    <div className="popup-header">
                                        <strong>{name}</strong>
                                        <button
                                            type="button"
                                            className={`favorite-star ${isFavorite ? 'active' : ''}`}
                                            onClick={() => toggleFavorite(name)}
                                            aria-pressed={isFavorite}
                                            aria-label={
                                                isFavorite
                                                    ? `Remove ${name} from favorites`
                                                    : `Add ${name} to favorites`
                                            }
                                        >
                                            {isFavorite ? '★' : '☆'}
                                        </button>
                                    </div>
                                    {count > 0 && <span>{count} upcoming event{count > 1 ? 's' : ''}</span>}
                                    {count === 0 && <span>No upcoming events at this location</span>}
                                    {count > 0 && <><br /><Link to={`/events?location=${encodeURIComponent(name)}`}>View events</Link></>}
                                </Popup>
                            </Marker>
                    )})}
                </MapContainer>
                <div className="map-legend">
                    <div>🔴 Favorite Location</div>
                    <div>🔵 Other Location</div>
                </div>
            </div>
        </div>
    )
}
import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { Link } from 'react-router-dom'
import { api, LOCATIONS } from './api.js'
import './Map.css'

export default function CampusMap() {
    const [events, setEvents] = useState([])
    useEffect(() => {api('/api/events').then(data => setEvents(data))}, [])

    const [favorites, setFavorites] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    // Load the user's saved favorite locations.
    useEffect(() => {
        api('/api/profile/favorites')
            .then(data => {
                setFavorites(data.favorite_locations ?? [])
            })
            .catch(err => setError(err.message))
            .finally(() => setLoading(false))
    }, [])

    // Add or remove a favorite location.
    async function toggleFavorite(location) {
        if (saving || loading) return

        setSaving(true)
        setError('')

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
        } catch (err) {
            setError(err.message)
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="map-container">
            <h1>Campus Map</h1>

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
                    return (
                    <Marker key={name} position={coords}>
                        <Popup>
                            <strong>{name}</strong>
                            <br />
                            {count > 0 && <span>{count} upcoming event{count > 1 ? 's' : ''}</span>}
                            {count === 0 && <span>No upcoming events at this location</span>}
                            {count > 0 && <><br /><Link to={`/events?location=${encodeURIComponent(name)}`}>View events</Link></>}
                        </Popup>
                    </Marker>
                )})}
            </MapContainer>

            <section className="locations-section">
                <h2>Locations</h2>

                <p>
                    Save your favorite courts and playing locations
                    to quickly find events near you.
                </p>

                <p className="favorites-count">
                    {favorites.length} favorite location(s)
                </p>

                {error && <p className="error">{error}</p>}

                {loading ? (
                    <p>Loading locations...</p>
                ) : (
                    <div className="locations-list">
                        {Object.keys(LOCATIONS).map(name => {
                            const isFavorite = favorites.includes(name)

                            return (
                                <div className="location-card" key={name}>
                                    <div>
                                        <h3>{name}</h3>

                                        <Link
                                            to={`/events?location=${encodeURIComponent(name)}`}
                                        >
                                            View events
                                        </Link>
                                    </div>

                                    <button
                                        type="button"
                                        className={`favorite-star ${isFavorite ? 'active' : ''}`}
                                        onClick={() => toggleFavorite(name)}
                                        disabled={saving}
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
                            )
                        })}
                    </div>
                )}
            </section>
        </div>
    )
}
import { useEffect, useState } from 'react'
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { Link } from 'react-router-dom'
import { api, LOCATIONS, LOCATION_SPORTS, locationPath } from './api.js'
import './Map.css'

export default function CampusMap() {
    const [events, setEvents] = useState([])
    const [favorites, setFavorites] = useState([])
    const [error, setError] = useState('')
    const defaultIcon = new L.Icon.Default();
    const redFavoriteIcon = new L.Icon.Default({ className: 'favorite-pin' });

    // [GenAI Use] Prompt: "I'm merging my event counts with my teammate's favorites in
    //     Map.jsx. How do I load the events? Why can't I just use api.get or whatever
    //     it is?"
    // [GenAI Use] LLM Response Start
    // useEffect(() => {api('/api/events').then(data => setEvents(data))}, [])
    // [GenAI Use] LLM Response End
    // [GenAI Use] Reflection: I did the rest of the merge myself, fixing the imports and
    //     keeping my event counts alongside the favorites code. I learned that calling
    //     the API directly in the component would run on every render, and since
    //     setEvents causes a re-render, it would loop forever. useEffect with [] loads
    //     the events once when the map opens. Tested both features after merging.
    useEffect(() => {
        api('/api/events')
            .then(data => setEvents(data))
            .catch(err => setError(err.message))
    }, [])
    useEffect(() => {
        api('/api/profile/favorites')
            .then(data => setFavorites(data.favorite_locations ?? []))
            .catch(err => setError(err.message))
    }, [])

    // Adds or removes a favorite, then saves the updated list.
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
            setError('')
        } catch (err) {
            setError(err.message)
        }
    }

    return (
        <div className="map-container">
            <h1>Campus Map</h1>
            <dl>
                <dt>Click a pin to see upcoming games and star your favorite spots.</dt>
            </dl>
            {error && <p className="error">{error}</p>}
            {/* [GenAI Use] Prompt: "I set up the Leaflet map with a pin for each spot in
                LOCATIONS. Can you fill in the center coordinates for UCLA and make the
                popup link go to that location's events?" */}
            {/* [GenAI Use] LLM Response Start
            center={[34.0715, -118.4465]}

            <Link to={`/events?location=${encodeURIComponent(name)}`}>View events</Link>
            [GenAI Use] LLM Response End */}
            {/* [GenAI Use] Reflection: The rest of the map setup was mine. We later moved
                the center slightly and switched the link to our /map/:name pages. */}
            {/* [GenAI Use] Prompt: "I added a legend to my map but it won't sit next to
                the map. Help me lay them out side by side." */}
            {/* [GenAI Use] LLM Response Start
            <div className="map-layout">
                ...my map and legend...
            </div>
            [GenAI Use] LLM Response End */}
            {/* [GenAI Use] Reflection: Only the wrapper div was added. The map and legend
                code itself was mine. */}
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
                        // Favorites get a red pin and everything else gets a blue one.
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
                                    <div className="popup-sports">
                                        {LOCATION_SPORTS[name].map((sport) => (
                                            <span className="tag" key={sport}>{sport}</span>
                                        ))}
                                    </div>
                                    {count > 0 && <span>{count} upcoming event{count > 1 ? 's' : ''}</span>}
                                    {count === 0 && <span>No upcoming events at this location</span>}
                                    <br />
                                    <Link to={locationPath(name)}>View location</Link>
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
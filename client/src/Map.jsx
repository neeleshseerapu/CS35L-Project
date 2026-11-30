import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import {useState, useEffect} from 'react'
import {api} from './api.js'
import 'leaflet/dist/leaflet.css'
import { Link } from 'react-router-dom'
import { LOCATIONS } from './api.js'

export default function CampusMap() {
    const [events, setEvents] = useState([])
    useEffect(() => {api('/api/events').then(data => setEvents(data))}, [])
    return (
        <div className="map-container">
            <h1>Campus Map</h1>
            <MapContainer center={[34.0722, -118.4470]} zoom={16} scrollWheelZoom={false} style={{ height: '500px' }}>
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
        </div>
    );
}
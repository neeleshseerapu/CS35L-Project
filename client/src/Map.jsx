import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { Link } from 'react-router-dom'
import { LOCATIONS } from './api.js'

export default function CampusMap() {
    return (
        <div className="map-container">
            <h1>Campus Map</h1>
            <MapContainer center={[34.0722, -118.4470]} zoom={16} scrollWheelZoom={false} style={{ height: '500px' }}>
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {Object.entries(LOCATIONS).map(([name, coords]) => (
                    <Marker key={name} position={coords}>
                        <Popup>
                            <strong>{name}</strong>
                            <br />
                            <Link to={`/events?location=${encodeURIComponent(name)}`}>View events</Link>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>
        </div>
    );
}
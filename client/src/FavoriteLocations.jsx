import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, LOCATIONS } from './api.js'
import './Map.css'

export default function FavoriteLocations() {
    const [favorites, setFavorites] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [isEditing, setIsEditing] = useState(false)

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
        <section className="locations-section">
            <h2>Favorite Locations</h2>
            {!isEditing && (
                <>
                    {favorites.length === 0 && <p>No favorite locations yet.</p>}
                    <p>
                        Save your favorite courts and playing locations
                        to quickly find events near you.
                    </p>

                    {favorites.length > 0 && (
                        <>
                            <p className="favorites-count">
                                {favorites.length} favorite location(s)
                            </p>
                            <ul>
                                {favorites.map((favorite) => (
                                    <li key={favorite}>{favorite}</li>
                                ))}
                            </ul>
                        </>
                    )}
                    <button className="btn" onClick={() => setIsEditing(true)}>
                        Edit favorites
                    </button>
                </>
            )}

            {error && <p className="error">{error}</p>}

            {isEditing && (
                <>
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
                    <button className="btn" onClick={() => setIsEditing(false)}>Done</button>
                </>
            )}
        </section>
    )
}
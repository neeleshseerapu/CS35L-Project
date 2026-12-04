import { useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { api, SPORTS, SKILL_LEVELS, LOCATIONS } from './api.js'
import EventCard from './EventCard.jsx'
import './Events.css'

const EMPTY_FORM = {
  sport: '',
  skillLevel: '',
  location: '',
  dateTime: '',
  playerLimit: '',
  description: ''
}

const NO_FILTERS = { sport: '', skill: '', date: '', location: '' }

const EMPTY_EDIT_FORM = { location: '', dateTime: '', description: '' }
/* [GenAI Use] Prompt: How do I convert a UTC timestamp
   into local time for a datetime-local input?
   [GenAI Use] LLM Response Start */
// convert the event time for the local date input
function toEditForm(event) {
  const start = new Date(event.startsAt)
  const localStart = new Date(
    start.getTime() - start.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 16)
/* [GenAI Use] LLM Response End
   [GenAI Use] Reflection: This helped me prevent the
   event time from changing when opening the edit form. */
  return {
    location: event.location,
    dateTime: localStart,
    description: event.description ?? ''
  }
}

function localDateTimeNow() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

// turn date filters into a one-day time range
function toQuery(filters) {
  const params = new URLSearchParams()
  if (filters.sport) params.set('sport', filters.sport)
  if (filters.skill) params.set('skill', filters.skill)
  if (filters.location.trim()) params.set('location', filters.location.trim())
  if (filters.date) {
    const from = new Date(`${filters.date}T00:00`)
    const to = new Date(from)
    to.setDate(to.getDate() + 1)
    params.set('from', from.toISOString())
    params.set('to', to.toISOString())
  }
  return params.toString()
}
// rank eligible events by sport, skill, and favorite location
function getSuggestedEvents(events, sports, favoriteLocations) {
  return events
    .filter(event =>
      /* [GenAI Use] Prompt: Why are some events missing from
   my recommendations even though they match my preferences?
   [GenAI Use] LLM Response Start */
      !event.isCancelled &&
      !event.isCreator &&
      !event.joined &&
      /* [GenAI Use] LLM Response End
   [GenAI Use] Reflection: I learned that events the user
   already joined are intentionally excluded from suggestions. */
      !event.isWaitlisted &&
      new Date(event.startsAt) > new Date()
    )
    .map(event => {
      const matchingSport = sports.find(
        sport => sport.sport === event.sport
      )

      if (!matchingSport) return null

      let score = 3
      const reasons = ['Matches your sport']

      if (matchingSport.skill === event.skillLevel) {
        score += 2
        reasons.push('Matches your skill level')
      }

      if (favoriteLocations.includes(event.location)) {
        score += 1
        reasons.push('Favorite location')
      }

      return { event, score, reasons }
    })
    .filter(Boolean)
    .sort((a, b) =>
      b.score - a.score ||
      new Date(a.event.startsAt) - new Date(b.event.startsAt)
    )
    .slice(0, 3)
}

function Events() {
  const [searchParams] = useSearchParams()
  const urlLocation = searchParams.get('location') ?? ''
  const eventToEdit = useLocation().state?.editEvent ?? null

  const [showForm, setShowForm] = useState(searchParams.get('create') === '1')
  const [events, setEvents] = useState(null)
  const [form, setForm] = useState({ ...EMPTY_FORM, location: urlLocation })
  const [formError, setFormError] = useState('')
  const [filters, setFilters] = useState({ ...NO_FILTERS, location: urlLocation })
  const [applied, setApplied] = useState({ ...NO_FILTERS, location: urlLocation })
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [version, setVersion] = useState(0)
  const [editingEvent, setEditingEvent] = useState(eventToEdit)
  const [editForm, setEditForm] = useState(eventToEdit ? toEditForm(eventToEdit) : EMPTY_EDIT_FORM)
  const [editError, setEditError] = useState('')
  const [favoriteLocations, setFavoriteLocations] = useState([])
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [favoritesLoading, setFavoritesLoading] = useState(true)
  const [favoritesError, setFavoritesError] = useState('')
  const [profileSports, setProfileSports] = useState([])
  const [suggestionEvents, setSuggestionEvents] = useState([])
  const [suggestionsLoading, setSuggestionsLoading] = useState(true)
  const [suggestionsError, setSuggestionsError] = useState('')
  useEffect(() => {
      api('/api/profile/favorites')
          .then(data => {
              setFavoriteLocations(data.favorite_locations ?? [])
          })
          .catch(err => {
              setFavoritesError(err.message)
          })
          .finally(() => {
              setFavoritesLoading(false)
          })
  }, [])
  // ignore responses after the component unmounts
  useEffect(() => {
    let cancelled = false

    api('/api/profile')
      .then(data => {
        if (!cancelled) {
          setProfileSports(data.profile_sports ?? [])
        }
      })
      .catch(err => {
        if (!cancelled) {
          setSuggestionsError(err.message)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSuggestionsLoading(false)
        }
      })

  return () => {
      cancelled = true
  }
}, [])
  // reload suggestions after event changes
  useEffect(() => {
    let cancelled = false

    api('/api/events')
      .then(data => {
        if (!cancelled) {
          setSuggestionEvents(data)
        }
      })
      .catch(err => {
        if (!cancelled) {
          setSuggestionsError(err.message)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSuggestionsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [version])

  useEffect(() => {
    let cancelled = false

    api(`/api/events?${toQuery(applied)}`)
      .then(data => {
        if (cancelled) return
        setEvents(data)
        setError('')
      })
      .catch(err => {
        if (cancelled) return
        setError(err.message)
      })

    return () => {
      cancelled = true
    }
  }, [applied, version])

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  function handleFilterChange(e) {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value
    })
  }

  function handleFilterSubmit(e) {
    e.preventDefault()
    setApplied(filters)
  }

  function handleFilterClear() {
    setFilters(NO_FILTERS)
    setApplied(NO_FILTERS)
    // Reset the favorite locations filter.
    setFavoritesOnly(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')

    try {
      await api('/api/events', {
        method: 'POST',
        body: {
          sport: form.sport,
          skillLevel: form.skillLevel,
          location: form.location,
          startsAt: form.dateTime ? new Date(form.dateTime).toISOString() : '',
          playerLimit: Number(form.playerLimit),
          description: form.description
        }
      })
      setForm(EMPTY_FORM)
      setShowForm(false)
      /* [GenAI Use] Prompt: How can I refresh the event list
   after creating an event without reloading the page?
   [GenAI Use] LLM Response Start */
      setVersion(current => current + 1)
      /* [GenAI Use] LLM Response End
   [GenAI Use] Reflection: Updating the version triggers
   the existing useEffect to fetch the latest events. */
    } catch (err) {
      setFormError(err.message)
    }
  }

  async function changeMembership(event, method) {
    setBusyId(event.id)
    try {
      await api(`/api/events/${event.id}/join`, { method })
      setActionError('')
    } catch (err) {
      setActionError(err.message)
    }
    setVersion(current => current + 1)
    setBusyId(null)
  }

  async function confirmAttendance(event) {
    setBusyId(event.id)
    try {
      await api(`/api/events/${event.id}/attendance`, { method: 'PUT' })
      setActionError('')
    } catch (err) {
      setActionError(err.message)
    }
    setVersion(current => current + 1)
    setBusyId(null)
  }

    // open the edit form with the event's existing details
function startEditing(event) {
  setEditingEvent(event)
  setEditForm(toEditForm(event))
  setEditError('')
  setShowForm(false)

  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  })
}

  function handleEditChange(e) {
    setEditForm(current => ({
      ...current,
      [e.target.name]: e.target.value
   }))
  }

  async function handleEditSubmit(e) {
    e.preventDefault()
    setEditError('')
    setBusyId(editingEvent.id)

    try {
      await api(`/api/events/${editingEvent.id}`, {
        method: 'PATCH',
        body: {
          location: editForm.location,
          startsAt: new Date(editForm.dateTime).toISOString(),
          description: editForm.description
        }
      })

      setEditingEvent(null)
      setVersion(current => current + 1)
    } catch (err) {
      setEditError(err.message)
    } finally {
      setBusyId(null)
   }
  }
  async function cancelEvent(event) {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this event? This cannot be undone.'
    )

    if (!confirmed) return

    setBusyId(event.id)
    setActionError('')

    try {
      await api(`/api/events/${event.id}/cancel`, {
      method: 'PATCH'
      })

      if (editingEvent?.id === event.id) {
        setEditingEvent(null)
      }

      setVersion(current => current + 1)
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const suggestedEvents = getSuggestedEvents(
    suggestionEvents,
    profileSports,
    favoriteLocations
  )

  const hasFilters = Object.values(applied).some(Boolean)
  // apply favorite locations on top of the selected filters
  const visibleEvents = favoritesOnly
      ? events?.filter(event =>
          favoriteLocations.includes(event.location) &&
          !event.isCancelled &&
          new Date(event.startsAt) > new Date()
      )
      : events
  return (
    <main className="events-page">
      <h1>UCLA Sports Events</h1>
      <p>Find games and connect with other Bruins!</p>

      <button className="btn btn-gold create-event-btn" onClick={() => setShowForm(!showForm)}>
        {showForm ? 'Cancel' : '+ Create Event'}
      </button>

      {showForm && (
        <form className="event-form" onSubmit={handleSubmit}>
          <h2>Create a Sporting Event</h2>

          <label>Sport</label>
          <select
            name="sport"
            value={form.sport}
            onChange={handleChange}
            required
          >
            <option value="">Select Sport</option>
            {SPORTS.map(sport => <option key={sport}>{sport}</option>)}
          </select>

          <label>Experience Level</label>
          <select
            name="skillLevel"
            value={form.skillLevel}
            onChange={handleChange}
            required
          >
            <option value="">Select Level</option>
            {SKILL_LEVELS.map(level => <option key={level}>{level}</option>)}
          </select>

          <label>Location</label>
          <select
              name="location"
              value={form.location}
              onChange={handleChange}
              required
          >
            <option value="">Select Location</option>
            {Object.keys(LOCATIONS).map((location) => (
                <option key={location}>{location}</option>
            ))}
          </select>

          <label>Date and Time</label>
          <input
            type="datetime-local"
            name="dateTime"
            value={form.dateTime}
            min={localDateTimeNow()}
            onChange={handleChange}
            required
          />

          <label>Player Limit</label>
          <input
            type="number"
            name="playerLimit"
            placeholder="e.g. 10"
            value={form.playerLimit}
            onChange={handleChange}
            min="2"
            max="100"
            required
          />

          <label>Description (optional)</label>
          <input
            type="text"
            name="description"
            placeholder="e.g. Full-court 5v5"
            maxLength={500}
            value={form.description}
            onChange={handleChange}
          />

          <button type="submit">Create Event</button>
          {formError && <p className="error">{formError}</p>}
        </form>
      )}
      {editingEvent && (
        <form className="event-form" onSubmit={handleEditSubmit}>
          <h2>Edit {editingEvent.sport} Event</h2>

          <label htmlFor="edit-location">Location</label>
          <select
            id="edit-location"
            name="location"
            value={editForm.location}
            onChange={handleEditChange}
            required
          >
            <option value="">Select Location</option>

            {!Object.keys(LOCATIONS).includes(editForm.location)
              && editForm.location && (
                <option value={editForm.location}>
                  {editForm.location}
                </option>
              )}

            {Object.keys(LOCATIONS).map(location => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>

          <label htmlFor="edit-date">Date and Time</label>
          <input
            id="edit-date"
            type="datetime-local"
            name="dateTime"
            value={editForm.dateTime}
            min={localDateTimeNow()}
            onChange={handleEditChange}
            required
          />

          <label htmlFor="edit-description">Description</label>
          <input
            id="edit-description"
            type="text"
            name="description"
            maxLength={500}
            value={editForm.description}
            onChange={handleEditChange}
          />

          <button type="submit" disabled={busyId !== null}>
            Save Changes
          </button>

          <button
            type="button"
            disabled={busyId !== null}
            onClick={() => setEditingEvent(null)}
          >
            Discard Changes
          </button>

          {editError && <p className="error">{editError}</p>}
        </form>
      )}
            {/* display personalized event recommendations */}
      <section className="suggested-events">
        <h2>Suggested for You</h2>

        <p className="suggested-subtitle">
          Recommended based on your sports, skill level
          and favorite locations.
        </p>

        {suggestionsError || favoritesError ? (
          <p className="error">
            Could not load personalized recommendations.
          </p>
        ) : suggestionsLoading || favoritesLoading ? (
          <p>Loading suggested events...</p>
        ) : suggestedEvents.length === 0 ? (
          <p className="empty">
            No suggested events right now. Check back later
            or update your sports and favorite locations.
          </p>
        ) : (
          suggestedEvents.map(({ event, reasons }) => (
            <div className="suggested-event" key={event.id}>

              {/* explain why this event was recommended */}
              <div className="suggested-reasons">
                {reasons.map(reason => (
                  <span className="suggested-tag" key={reason}>
                    {reason}
                  </span>
                ))}
              </div>

              {/* reuse the existing event card and membership actions */}
              <EventCard
                event={event}
                busy={busyId === event.id}
                onJoin={target => changeMembership(target, 'POST')}
                onLeave={target => changeMembership(target, 'DELETE')}
                onConfirm={target => confirmAttendance(target)}
                onEdit={startEditing}
                onCancel={cancelEvent}
              />
            </div>
          ))
        )}
      </section>
      <h2>Upcoming Events</h2>

      <form className="filter-bar" onSubmit={handleFilterSubmit}>
        <label>
          Sport
          <select name="sport" value={filters.sport} onChange={handleFilterChange}>
            <option value="">Any sport</option>
            {SPORTS.map(sport => <option key={sport}>{sport}</option>)}
          </select>
        </label>
        <label>
          Experience level
          <select name="skill" value={filters.skill} onChange={handleFilterChange}>
            <option value="">Any level</option>
            {SKILL_LEVELS.map(level => <option key={level}>{level}</option>)}
          </select>
        </label>
        <label>
          Date
          <input type="date" name="date" value={filters.date} onChange={handleFilterChange} />
        </label>
        <label>
          Location
          <select
              name="location"
              value={filters.location}
              onChange={handleFilterChange}
          >
            <option value="">Select Location</option>
            {Object.keys(LOCATIONS).map((location) => (
                <option key={location}>{location}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn">Filter</button>
        <button type="button" className="btn btn-secondary" onClick={handleFilterClear}>Clear</button>
      </form>
      {/* allow users to filter events by their favorite locations */}
      <div className="favorite-filter">
          <label className="favorite-filter-label">
              <input
                  type="checkbox"
                  checked={favoritesOnly}
                  disabled={favoritesLoading || !!favoritesError}
                  onChange={e => setFavoritesOnly(e.target.checked)}
              />

              <span>Favorite locations only</span>
          </label>

          {/* display the number of saved favorite locations */}
          <p className="favorite-filter-count">
              {favoriteLocations.length} saved location(s)
          </p>

          {/* display an error if favorites cannot be retrieved */}
          {favoritesError && (
              <p className="error">{favoritesError}</p>
          )}
      </div>
      {error && <p className="error">{error}</p>}
      {actionError && <p className="error">{actionError}</p>}

      {/* display an appropriate message when no events match */}
      {visibleEvents && visibleEvents.length === 0 && (
          <p className="empty">
              {favoritesOnly
                  ? favoriteLocations.length === 0
                      ? 'You have no favorite locations yet. Visit the Map page to add some.'
                      : 'No upcoming events match your favorite locations and selected filters.'
                  : hasFilters
                      ? 'No events match your filters.'
                      : 'No events yet. Create the first one!'}
    </p>
)}

      {/* display events that match the user's selected filters. */}
      {visibleEvents && visibleEvents.map(event => (
        <EventCard
          key={event.id}
          event={event}
          busy={busyId === event.id}
          onJoin={target => changeMembership(target, 'POST')}
          onLeave={target => changeMembership(target, 'DELETE')}
          onConfirm={target => confirmAttendance(target)}
          onEdit={startEditing}
          onCancel={cancelEvent}
        />
      ))}
    </main>
  )
}

export default Events

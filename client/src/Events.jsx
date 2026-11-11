
import { useState } from 'react'
import './Events.css'

function Events() {
  const [showForm, setShowForm] = useState(false)
  const [events, setEvents] = useState([])
  const [form, setForm] = useState({
    sport: '',
    skillLevel: '',
    location: '',
    dateTime: '',
    playerLimit: ''
  })

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  function handleSubmit(e) {
    e.preventDefault()

    const newEvent = {
      id: crypto.randomUUID(),
      ...form,
      playerLimit: Number(form.playerLimit),
      participants: []
    }

    setEvents([...events, newEvent])

    setForm({
      sport: '',
      skillLevel: '',
      location: '',
      dateTime: '',
      playerLimit: ''
    })

    setShowForm(false)
  }

  return (
    <main className="events-page">
      <h1>UCLA Sports Events</h1>
      <p>Find games and connect with other Bruins!</p>

      <button className="create-event-btn" onClick={() => setShowForm(!showForm)}>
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
            <option>Basketball</option>
            <option>Soccer</option>
            <option>Tennis</option>
            <option>Volleyball</option>
            <option>Football</option>
          </select>

          <label>Experience Level</label>
          <select
            name="skillLevel"
            value={form.skillLevel}
            onChange={handleChange}
            required
          >
            <option value="">Select Level</option>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>

          <label>Location</label>
          <input
            type="text"
            name="location"
            placeholder="e.g. Wooden Center"
            value={form.location}
            onChange={handleChange}
            required
          />

          <label>Date and Time</label>
          <input
            type="datetime-local"
            name="dateTime"
            value={form.dateTime}
            min={new Date().toISOString().slice(0, 16)}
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
            required
          />

          <button type="submit">Create Event</button>
        </form>
      )}

      <h2>Upcoming Events</h2>

      {events.length === 0 ? (
        <p>No events yet. Create the first one!</p>
      ) : (
        events.map(event => (
          <div
            key={event.id}
            style={{
              border: '1px solid gray',
              padding: '15px',
              marginTop: '15px',
              borderRadius: '8px'
            }}
          >
            <h3>{event.sport}</h3>
            <p>Skill Level: {event.skillLevel}</p>
            <p>Location: {event.location}</p>
            <p>
              Time: {new Date(event.dateTime).toLocaleString()}
            </p>
            <p>Player Limit: {event.playerLimit}</p>
            <p>Players Joined: {event.participants.length}</p>
          </div>
        ))
      )}
    </main>
  )
}

export default Events

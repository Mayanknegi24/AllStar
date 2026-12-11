import React, { useEffect, useState } from 'react'
import { useAppContext } from '../context/AppContext'
import EventCard from '../components/EventCard'
import Loading from '../components/Loading'
import BlurCircle from '../components/BlurCircle'

const CATEGORIES = ['All', 'Concert', 'College Fest', 'Workshop', 'Seminar', 'Sports Event']

const Events = () => {
  const { axios } = useAppContext()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('All')

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const params = activeCategory !== 'All' ? `?category=${encodeURIComponent(activeCategory)}` : ''
        const { data } = await axios.get(`/api/events${params}`)
        if (data.success) setEvents(data.events)
      } catch (error) {
        console.error(error)
      } finally {
        setLoading(false)
      }
    }
    setLoading(true)
    fetchEvents()
  }, [axios, activeCategory])

  return (
    <div className='min-h-screen px-6 md:px-16 lg:px-40 pt-30 md:pt-40 pb-20 relative'>
      <BlurCircle top='0' right='0' />
      <BlurCircle bottom='200px' left='-100px' />

      <div className='max-w-7xl mx-auto'>
        <div className='mb-10'>
          <h1 className='text-4xl md:text-5xl font-bold mb-3'>
            Upcoming <span className='text-primary'>Events</span>
          </h1>
          <p className='text-gray-400 text-lg'>Concerts, fests, workshops and more — all in one place.</p>
        </div>

        {/* Category Filter */}
        <div className='flex gap-2 flex-wrap mb-10'>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition cursor-pointer
                ${activeCategory === cat
                  ? 'bg-primary text-white'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <Loading />
        ) : events.length === 0 ? (
          <div className='text-center py-20'>
            <p className='text-gray-500 text-lg'>No events found{activeCategory !== 'All' ? ` in "${activeCategory}"` : ''}.</p>
          </div>
        ) : (
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'>
            {events.map(event => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Events


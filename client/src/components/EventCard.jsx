import React from 'react'
import { Link } from 'react-router-dom'
import { CalendarIcon, MapPinIcon, UsersIcon, TagIcon } from 'lucide-react'

const CATEGORY_COLORS = {
  'Concert':      'bg-purple-500/20 text-purple-300',
  'College Fest': 'bg-blue-500/20 text-blue-300',
  'Workshop':     'bg-yellow-500/20 text-yellow-300',
  'Seminar':      'bg-green-500/20 text-green-300',
  'Sports Event': 'bg-orange-500/20 text-orange-300',
  'Comedy Show':  'bg-pink-500/20 text-pink-300',
}

const EventCard = ({ event }) => {
  const totalSold = event.ticketTypes?.reduce((sum, t) => sum + (t.sold || 0), 0) || 0
  const availableSeats = event.capacity - totalSold
  const minPrice = event.ticketTypes?.length
    ? Math.min(...event.ticketTypes.map(t => t.price))
    : 0

  return (
    <Link
      to={`/events/${event._id}`}
      className='group bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden hover:border-primary/40 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/10 flex flex-col'
    >
      <div className='relative overflow-hidden h-48'>
        <img
          src={event.image}
          alt={event.title}
          className='w-full h-full object-cover group-hover:scale-105 transition-transform duration-500'
        />
        <span className={`absolute top-3 left-3 text-xs font-semibold px-3 py-1 rounded-full backdrop-blur-md bg-gray-900/80 shadow-sm ${CATEGORY_COLORS[event.category] || 'bg-gray-500/20 text-gray-300'}`}>
          {event.category}
        </span>
      </div>

      <div className='p-4 flex flex-col flex-1'>
        <h3 className='font-bold text-lg leading-tight line-clamp-2 mb-3'>{event.title}</h3>

        <div className='space-y-2 text-sm text-gray-400 mb-4'>
          <div className='flex items-center gap-2'>
            <CalendarIcon className='w-4 h-4 text-primary shrink-0' />
            <span>{new Date(event.eventDateTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <div className='flex items-center gap-2'>
            <MapPinIcon className='w-4 h-4 text-primary shrink-0' />
            <span className='line-clamp-1'>{event.venue}, {event.city}</span>
          </div>
          <div className='flex items-center gap-2'>
            <UsersIcon className='w-4 h-4 text-primary shrink-0' />
            <span>{availableSeats} seats remaining</span>
          </div>
        </div>

        <div className='mt-auto flex items-center justify-between'>
          <div>
            <p className='text-xs text-gray-500'>Starting from</p>
            <p className='text-lg font-bold text-primary'>₹{minPrice}</p>
          </div>
          <span className='text-xs bg-primary/10 text-primary px-3 py-1.5 rounded-full font-medium group-hover:bg-primary group-hover:text-white transition-colors'>
            Book Now →
          </span>
        </div>
      </div>
    </Link>
  )
}

export default EventCard


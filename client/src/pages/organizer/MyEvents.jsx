import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAppContext } from '../../context/AppContext'
import Loading from '../../components/Loading'
import { PlusCircleIcon, Pencil, Trash2Icon, CalendarIcon } from 'lucide-react'
import toast from 'react-hot-toast'

const STATUS_COLORS = {
  draft:     'bg-gray-500/20 text-gray-400',
  published: 'bg-green-500/20 text-green-300',
  completed: 'bg-blue-500/20 text-blue-300',
  cancelled: 'bg-red-500/20 text-red-400',
}

const MyEvents = () => {
  const { axios, getToken } = useAppContext()
  const navigate = useNavigate()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchEvents = async () => {
    try {
      const token = await getToken()
      const { data } = await axios.get('/api/organizer/events', {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (data.success) setEvents(data.events)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchEvents() }, [])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this event?')) return
    try {
      const token = await getToken()
      const { data } = await axios.delete(`/api/events/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (data.success) {
        toast.success('Event deleted')
        setEvents(events.filter(e => e._id !== id))
      } else {
        toast.error(data.message)
      }
    } catch {
      toast.error('Failed to delete')
    }
  }

  if (loading) return <Loading />

  return (
    <div className='p-6'>
      <div className='flex items-center justify-between mb-6'>
        <div className='flex items-center gap-3'>
          <CalendarIcon className='w-8 h-8 text-primary' />
          <h1 className='text-3xl font-bold'>My Events</h1>
        </div>
        <Link
          to='/organizer/events/new'
          className='flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition'
        >
          <PlusCircleIcon className='w-4 h-4' /> Create Event
        </Link>
      </div>

      {events.length === 0 ? (
        <div className='text-center py-20'>
          <p className='text-gray-500 mb-4'>You haven't created any events yet.</p>
          <Link to='/organizer/events/new' className='text-primary underline'>Create your first event</Link>
        </div>
      ) : (
        <div className='bg-gray-800 rounded-xl border border-gray-700 overflow-hidden'>
          <table className='w-full text-left text-sm'>
            <thead className='bg-gray-900 border-b border-gray-700 text-gray-400'>
              <tr>
                <th className='p-4 font-medium'>Event</th>
                <th className='p-4 font-medium'>Date</th>
                <th className='p-4 font-medium'>Status</th>
                <th className='p-4 font-medium'>Registered</th>
                <th className='p-4 font-medium'>Revenue</th>
                <th className='p-4 font-medium text-right'>Actions</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-gray-700'>
              {events.map(event => {
                const revenue = event.ticketTypes?.reduce((s, t) => s + (t.sold || 0) * t.price, 0) || 0
                return (
                  <tr key={event._id} className='hover:bg-gray-750'>
                    <td className='p-4'>
                      <div className='flex items-center gap-3'>
                        <img src={event.image} alt="" className='w-10 h-10 rounded-lg object-cover' />
                        <div>
                          <p className='font-medium line-clamp-1'>{event.title}</p>
                          <p className='text-xs text-gray-500'>{event.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className='p-4 text-gray-400'>
                      {new Date(event.eventDateTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className='p-4'>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${STATUS_COLORS[event.status] || ''}`}>
                        {event.status}
                      </span>
                    </td>
                    <td className='p-4'>
                      <span className='font-medium'>{event.sold}</span>
                      <span className='text-gray-500'>/{event.capacity}</span>
                    </td>
                    <td className='p-4 font-medium text-green-400'>₹{revenue.toLocaleString()}</td>
                    <td className='p-4 text-right'>
                      <div className='flex items-center justify-end gap-2'>
                        <button
                          onClick={() => navigate(`/organizer/events/edit/${event._id}`)}
                          className='p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition cursor-pointer'
                        >
                          <Pencil className='w-4 h-4' />
                        </button>
                        <button
                          onClick={() => handleDelete(event._id)}
                          className='p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition cursor-pointer'
                        >
                          <Trash2Icon className='w-4 h-4' />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default MyEvents


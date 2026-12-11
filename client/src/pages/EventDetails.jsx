import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAppContext } from '../context/AppContext'
import Loading from '../components/Loading'
import BlurCircle from '../components/BlurCircle'
import EventBookingPanel from '../components/EventBookingPanel'
import EventScheduleAccordion from '../components/EventScheduleAccordion'
import { MapPinIcon, CalendarIcon, UsersIcon, StarIcon, CheckCircleIcon } from 'lucide-react'
import toast from 'react-hot-toast'

const CATEGORY_COLORS = {
  'Concert': 'bg-purple-500/20 text-purple-300',
  'College Fest': 'bg-blue-500/20 text-blue-300',
  'Workshop': 'bg-yellow-500/20 text-yellow-300',
  'Seminar': 'bg-green-500/20 text-green-300',
  'Sports Event': 'bg-orange-500/20 text-orange-300',
}

const EventDetails = () => {
  const { id } = useParams()
  const { axios, getToken, user } = useAppContext()
  const [event, setEvent] = useState(null)
  const [schedule, setSchedule] = useState([])
  const [reviews, setReviews] = useState([])
  const [reviewSummary, setReviewSummary] = useState({ averageRating: 0, reviewCount: 0 })
  const [rating, setRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [eventRes, reviewsRes, summaryRes] = await Promise.all([
          axios.get(`/api/events/${id}`),
          axios.get(`/api/event-reviews/${id}`),
          axios.get(`/api/event-reviews/${id}/summary`),
        ])
        if (eventRes.data.success) {
          setEvent(eventRes.data.event)
          setSchedule(eventRes.data.schedule || [])
        }
        if (reviewsRes.data.success) setReviews(reviewsRes.data.reviews)
        if (summaryRes.data.success) setReviewSummary(summaryRes.data)
      } catch (error) {
        console.error(error)
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [axios, id])

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!user) return toast.error('Please sign in to leave a review')
    setSubmitting(true)
    try {
      const token = await getToken()
      const { data } = await axios.post(
        '/api/event-reviews',
        { eventId: id, rating, reviewText },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (data.success) {
        toast.success(data.message)
        setReviewText('')
        // Refresh reviews
        const [r, s] = await Promise.all([
          axios.get(`/api/event-reviews/${id}`),
          axios.get(`/api/event-reviews/${id}/summary`),
        ])
        if (r.data.success) setReviews(r.data.reviews)
        if (s.data.success) setReviewSummary(s.data)
      } else {
        toast.error(data.message)
      }
    } catch {
      toast.error('Failed to submit review')
    } finally {
      setSubmitting(false)
    }
  }

  const renderStars = (val) => Array.from({ length: 5 }).map((_, i) => (
    <StarIcon key={i} className={`w-4 h-4 ${i < val ? 'fill-primary text-primary' : 'text-gray-600'}`} />
  ))

  const totalSold = event?.ticketTypes?.reduce((s, t) => s + (t.sold || 0), 0) || 0

  if (loading) return <Loading />
  if (!event) return <div className='pt-40 text-center text-gray-400'>Event not found.</div>

  return (
    <div className='min-h-screen pt-20 pb-20 relative'>
      <BlurCircle top='0' right='0' />

      {/* Hero */}
      <div className='preserve-dark relative h-72 md:h-96 overflow-hidden'>
        <img src={event.image} alt={event.title} className='w-full h-full object-cover' />
        <div className='absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent' />
        <div className='absolute bottom-0 left-0 right-0 px-6 md:px-16 lg:px-40 pb-8'>
          <span className={`text-xs font-semibold px-3 py-1 rounded-full mb-3 inline-block backdrop-blur-md ${CATEGORY_COLORS[event.category] || 'bg-gray-500/20 text-gray-300'}`}>
            {event.category}
          </span>
          <h1 className='text-3xl md:text-5xl font-bold text-white leading-tight'>{event.title}</h1>
        </div>
      </div>

      {/* Body */}
      <div className='px-6 md:px-16 lg:px-40 mt-10'>
        <div className='grid grid-cols-1 lg:grid-cols-3 gap-10 max-w-7xl mx-auto'>

          {/* Left — Info */}
          <div className='lg:col-span-2 space-y-8'>
            {/* Meta */}
            <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
              <div className='bg-gray-900 border border-gray-800 rounded-xl p-4 flex items-start gap-3'>
                <CalendarIcon className='w-5 h-5 text-primary mt-0.5' />
                <div>
                  <p className='text-xs text-gray-500 mb-0.5'>Date & Time</p>
                  <p className='text-sm font-medium'>
                    {new Date(event.eventDateTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                  <p className='text-sm text-primary'>
                    {new Date(event.eventDateTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
              <div className='bg-gray-900 border border-gray-800 rounded-xl p-4 flex items-start gap-3'>
                <MapPinIcon className='w-5 h-5 text-primary mt-0.5' />
                <div>
                  <p className='text-xs text-gray-500 mb-0.5'>Venue</p>
                  <p className='text-sm font-medium'>{event.venue}</p>
                  <p className='text-sm text-gray-400'>{event.city}</p>
                </div>
              </div>
              <div className='bg-gray-900 border border-gray-800 rounded-xl p-4 flex items-start gap-3'>
                <UsersIcon className='w-5 h-5 text-primary mt-0.5' />
                <div>
                  <p className='text-xs text-gray-500 mb-0.5'>Capacity</p>
                  <p className='text-sm font-medium'>{event.capacity} Total</p>
                  <p className='text-sm text-gray-400'>{totalSold} Registered</p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h2 className='text-xl font-bold mb-3'>About this Event</h2>
              <p className='text-gray-400 leading-relaxed whitespace-pre-line'>{event.description}</p>
            </div>

            {/* Schedule */}
            <EventScheduleAccordion schedule={schedule} />

            {/* Reviews */}
            <div className='border-t border-gray-800 pt-8'>
              <div className='flex items-center gap-4 mb-6'>
                <h2 className='text-xl font-bold'>Reviews</h2>
                {reviewSummary.reviewCount > 0 && (
                  <div className='flex items-center gap-2'>
                    <div className='flex'>{renderStars(Math.round(reviewSummary.averageRating))}</div>
                    <span className='font-bold'>{reviewSummary.averageRating}</span>
                    <span className='text-gray-400 text-sm'>({reviewSummary.reviewCount})</span>
                  </div>
                )}
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                <div className='space-y-4'>
                  {reviews.length > 0 ? reviews.map(rev => (
                    <div key={rev._id} className='bg-gray-900 border border-gray-800 rounded-xl p-4'>
                      <div className='flex items-center gap-3 mb-3'>
                        <div className='w-9 h-9 rounded-full bg-gray-700 flex items-center justify-center font-bold text-sm overflow-hidden'>
                          {rev.user?.image ? <img src={rev.user.image} alt="" className='w-full h-full object-cover' /> : rev.user?.name?.charAt(0)}
                        </div>
                        <div>
                          <p className='font-medium text-sm flex items-center gap-1'>
                            {rev.user?.name}
                            {rev.verifiedViewer && <CheckCircleIcon className='w-3 h-3 text-green-400' />}
                          </p>
                          <div className='flex'>{renderStars(rev.rating)}</div>
                        </div>
                      </div>
                      <p className='text-sm text-gray-300'>{rev.reviewText}</p>
                    </div>
                  )) : (
                    <p className='text-gray-500 text-sm py-4'>No reviews yet. Be the first!</p>
                  )}
                </div>

                {/* Write Review */}
                <div className='bg-gray-900 border border-gray-800 rounded-xl p-4 h-fit'>
                  <h3 className='font-semibold mb-3'>Write a Review</h3>
                  {user ? (
                    <form onSubmit={handleReviewSubmit}>
                      <div className='flex gap-1 justify-center mb-4'>
                        {[1,2,3,4,5].map(s => (
                          <button key={s} type='button' onClick={() => setRating(s)} className='cursor-pointer'>
                            <StarIcon className={`w-8 h-8 transition ${rating >= s ? 'fill-primary text-primary' : 'text-gray-600'}`} />
                          </button>
                        ))}
                      </div>
                      <textarea
                        value={reviewText}
                        onChange={e => setReviewText(e.target.value)}
                        placeholder='Share your experience...'
                        required
                        className='w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-sm min-h-28 mb-3 focus:border-primary outline-none resize-none'
                      />
                      <button type='submit' disabled={submitting}
                        className='w-full py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 cursor-pointer transition'>
                        {submitting ? 'Submitting...' : 'Submit Review'}
                      </button>
                      <p className='text-center text-xs text-gray-500 mt-2'>Only verified ticket holders can review.</p>
                    </form>
                  ) : (
                    <p className='text-sm text-gray-500 text-center py-4'>Sign in to write a review.</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right — Booking Panel */}
          <div>
            <EventBookingPanel event={event} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default EventDetails


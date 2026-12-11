import React, { useEffect, useState } from 'react'
import Loading from '../components/Loading'
import BlurCircle from '../components/BlurCircle'
import timeFormat from '../lib/timeFormat'
import { dateFormat } from '../lib/dateFormat'
import { useAppContext } from '../context/AppContext'
import { Link } from 'react-router-dom'
import { ChevronDownIcon, ChevronUpIcon, UtensilsIcon, TicketIcon } from 'lucide-react'
import QRCode from 'react-qr-code'

const currency = import.meta.env.VITE_CURRENCY || '₹'

const MyBookings = () => {
  const { axios, getToken, user, image_base_url } = useAppContext()

  const [bookings, setBookings] = useState([])
  // Map of bookingId -> FoodOrder
  const [foodOrderMap, setFoodOrderMap] = useState({})
  const [isLoading, setIsLoading] = useState(true)
  // Track which booking's food section is expanded
  const [expandedFood, setExpandedFood] = useState({})

  useEffect(() => {
    const loadAll = async () => {
      try {
        const token = await getToken()
        if (!token) { setIsLoading(false); return }

        // Fetch bookings and food orders in parallel
        const [bookingsRes, foodRes] = await Promise.all([
          axios.get('/api/user/bookings', { headers: { Authorization: `Bearer ${token}` } }),
          axios.get('/api/user/food-orders', { headers: { Authorization: `Bearer ${token}` } }),
        ])

        if (bookingsRes.data.success) setBookings(bookingsRes.data.bookings)

        if (foodRes.data.success) {
          // Build a map: bookingId (string) → FoodOrder
          const map = {}
          for (const order of foodRes.data.orders) {
            const bId = order.bookingId?.toString?.() || order.bookingId
            if (bId) map[bId] = order
          }
          setFoodOrderMap(map)
        }
      } catch (error) {
        console.log(error)
      }
      setIsLoading(false)
    }

    if (user) {
      loadAll()
    } else {
      setIsLoading(false)
    }
  }, [axios, getToken, user])

  const toggleFood = (bookingId) =>
    setExpandedFood((prev) => ({ ...prev, [bookingId]: !prev[bookingId] }))

  return !isLoading ? (
    <div className='relative px-6 md:px-16 lg:px-40 pt-30 md:pt-40 min-h-[80vh]'>
      <BlurCircle top="100px" left="100px"/>
      <div>
        <BlurCircle bottom="0px" left="600px"/>
      </div>
      <h1 className='text-lg font-semibold mb-4'>My Bookings</h1>

      {bookings.map((item, index) => {
        const bookingIdStr = item._id?.toString?.() || item._id
        const foodOrder = foodOrderMap[bookingIdStr]
        const isExpanded = expandedFood[bookingIdStr]
        const isEvent = item.bookingType === 'event'

        return (
          <div key={index} className='flex flex-col bg-primary/8 border border-primary/20 rounded-lg mt-4 p-2 max-w-3xl'>
            {/* Booking row */}
            <div className='flex flex-col md:flex-row justify-between'>
              <div className='flex flex-col md:flex-row'>
                {isEvent ? (
                  /* Event booking */
                  <>
                    {item.event?.image && (
                      <img src={item.event.image} alt="" className='md:max-w-45 aspect-video h-auto object-cover rounded' />
                    )}
                    <div className='flex flex-col p-4'>
                      <span className='text-xs text-primary font-semibold mb-1'>{item.event?.category || 'Event'}</span>
                      <p className='text-lg font-semibold'>{item.event?.title || 'Event'}</p>
                      <p className='text-gray-400 text-sm'>{item.event?.venue}, {item.event?.city}</p>
                      <p className='text-gray-400 text-sm mt-auto'>
                        {item.event?.eventDateTime ? dateFormat(item.event.eventDateTime) : ''}
                      </p>
                    </div>
                  </>
                ) : (
                  /* Movie booking */
                  <>
                    <img src={image_base_url + item.show?.movie?.poster_path} alt="" className='md:max-w-45 aspect-video h-auto object-cover object-bottom rounded'/>
                    <div className='flex flex-col p-4'>
                      <p className='text-lg font-semibold'>{item.show?.movie?.title}</p>
                      <p className='text-gray-400 text-sm'>{timeFormat(item.show?.movie?.runtime)}</p>
                      <p className='text-gray-400 text-sm mt-auto'>{item.show?.showDateTime ? dateFormat(item.show.showDateTime) : ''}</p>
                    </div>
                  </>
                )}
              </div>

              <div className='flex flex-col md:items-end md:text-right justify-between p-4'>
                <div className='flex items-center gap-4'>
                  <p className='text-2xl font-semibold mb-3'>{currency}{item.amount}</p>
                  {item.isPaid ? (
                    <span className='bg-green-500/20 text-green-300 px-4 py-1.5 mb-3 text-sm rounded-full font-medium'>
                      Paid
                    </span>
                  ) : (
                    <Link to={item.paymentLink} className='bg-primary px-4 py-1.5 mb-3 text-sm rounded-full font-medium cursor-pointer'>
                      Pay Now
                    </Link>
                  )}
                </div>
                <div className='text-sm'>
                  {isEvent ? (
                    <p><span className='text-gray-400'>Tickets:</span> {item.quantity || 1}</p>
                  ) : (
                    <>
                      <p><span className='text-gray-400'>Total Tickets:</span> {item.bookedSeats?.length}</p>
                      <p><span className='text-gray-400'>Seat Number:</span> {item.bookedSeats?.join(", ")}</p>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Ticket section — shown only if ticket exists and paid */}
            {item.isPaid && item.ticketCode && (
              <div className='mt-4 mb-2 p-4 bg-gray-800/30 rounded-lg flex flex-col md:flex-row items-center justify-between border border-gray-700/50'>
                <div className='flex items-center gap-3 mb-4 md:mb-0'>
                  <div className='bg-white p-2 rounded-md'>
                    <QRCode value={JSON.stringify({ ticketCode: item.ticketCode })} size={80} />
                  </div>
                  <div>
                    <p className='text-xs text-gray-400 flex items-center gap-1'><TicketIcon className="w-3 h-3" /> Entry Ticket</p>
                    <p className='text-lg font-mono font-semibold text-primary tracking-wider'>{item.ticketCode}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${item.ticketStatus === 'active' ? 'bg-green-500/20 text-green-300' : 'bg-gray-500/20 text-gray-300'}`}>
                      {item.ticketStatus.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Food order section — shown only if a food order exists for this booking */}
            {foodOrder && item.isPaid && (
              <div className='mt-2 border-t border-primary/15 pt-2 px-2'>
                <button
                  onClick={() => toggleFood(bookingIdStr)}
                  className='flex items-center gap-2 text-sm text-gray-400 hover:text-white transition cursor-pointer py-1'
                >
                  <UtensilsIcon className='w-4 h-4 text-primary' />
                  <span>Food & Beverages</span>
                  {isExpanded ? <ChevronUpIcon className='w-4 h-4 ml-auto' /> : <ChevronDownIcon className='w-4 h-4 ml-auto' />}
                </button>

                {isExpanded && (
                  <div className='mt-2 space-y-2 pb-2'>
                    {foodOrder.items.map((fi, i) => (
                      <div key={i} className='flex items-center justify-between text-sm px-1'>
                        <span className='text-gray-300'>{fi.quantity}× {fi.name}</span>
                        <span className='text-gray-400'>{currency}{fi.price * fi.quantity}</span>
                      </div>
                    ))}
                    <div className='flex items-center justify-between text-sm font-semibold border-t border-white/10 pt-2 px-1'>
                      <span>Food Subtotal</span>
                      <span className='text-primary'>{currency}{foodOrder.subtotal}</span>
                    </div>

                    {/* Pickup code */}
                    <div className='mt-3 rounded-lg border border-primary/40 bg-primary/5 p-3 text-center'>
                      <p className='text-xs text-gray-400 mb-1'>Show this code at the snack counter</p>
                      <p className='text-2xl font-bold tracking-widest text-primary font-mono'>
                        {foodOrder.pickupCode}
                      </p>
                      <p className={`text-xs mt-1 ${
                        foodOrder.status === 'ready' ? 'text-green-400' :
                        foodOrder.status === 'collected' ? 'text-gray-400' :
                        'text-amber-400'
                      }`}>
                        Status: {foodOrder.status}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}

      {bookings.length === 0 && (
        <p className='text-gray-500 mt-8'>No bookings yet.</p>
      )}
    </div>
  ) : <Loading />
}

export default MyBookings

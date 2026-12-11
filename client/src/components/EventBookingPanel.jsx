import React, { useState } from 'react'
import { useAppContext } from '../context/AppContext'
import toast from 'react-hot-toast'
import { TicketIcon, MinusIcon, PlusIcon } from 'lucide-react'

const EventBookingPanel = ({ event }) => {
  const { axios, getToken, user } = useAppContext()

  const [selectedTypeId, setSelectedTypeId] = useState(event.ticketTypes?.[0]?._id || '')
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)

  const selectedType = event.ticketTypes?.find(t => t._id === selectedTypeId)
  const totalPrice = selectedType ? selectedType.price * quantity : 0
  const remaining = selectedType ? selectedType.capacity - (selectedType.sold || 0) : 0
  const maxQty = Math.min(10, remaining)

  const handleBook = async () => {
    if (!user) return toast.error('Please sign in to book tickets')
    if (!selectedTypeId) return toast.error('Please select a ticket type')
    if (quantity < 1) return toast.error('Quantity must be at least 1')

    setLoading(true)
    try {
      const token = await getToken()
      const { data } = await axios.post(
        `/api/events/${event._id}/book`,
        { ticketTypeId: selectedTypeId, quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      if (data.success) {
        window.location.href = data.url
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (!event.ticketTypes || event.ticketTypes.length === 0) {
    return (
      <div className='bg-gray-900 border border-gray-800 rounded-2xl p-6 text-center text-gray-500'>
        No tickets available yet.
      </div>
    )
  }

  return (
    <div className='bg-gray-900 border border-gray-800 rounded-2xl p-6 sticky top-24'>
      <h3 className='text-lg font-bold mb-4 flex items-center gap-2'>
        <TicketIcon className='w-5 h-5 text-primary' /> Book Tickets
      </h3>

      {/* Ticket Type Selector */}
      <div className='mb-4'>
        <label className='block text-sm text-gray-400 mb-2'>Ticket Type</label>
        <div className='space-y-2'>
          {event.ticketTypes.map(type => {
            const typeRemaining = type.capacity - (type.sold || 0)
            const isSelected = type._id === selectedTypeId
            const isSoldOut = typeRemaining <= 0

            return (
              <button
                key={type._id}
                onClick={() => !isSoldOut && setSelectedTypeId(type._id)}
                disabled={isSoldOut}
                className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition cursor-pointer
                  ${isSoldOut ? 'border-gray-800 opacity-50 cursor-not-allowed' : ''}
                  ${isSelected && !isSoldOut ? 'border-primary bg-primary/10' : 'border-gray-700 hover:border-gray-600'}
                `}
              >
                <div>
                  <p className='font-medium text-sm'>{type.name}</p>
                  <p className='text-xs text-gray-500'>{typeRemaining} remaining</p>
                </div>
                <p className={`font-bold ${isSelected ? 'text-primary' : 'text-white'}`}>
                  ₹{type.price}
                </p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Quantity */}
      <div className='mb-6'>
        <label className='block text-sm text-gray-400 mb-2'>Quantity</label>
        <div className='flex items-center gap-4'>
          <button
            onClick={() => setQuantity(q => Math.max(1, q - 1))}
            className='w-9 h-9 rounded-full border border-gray-700 flex items-center justify-center hover:border-primary transition cursor-pointer'
          >
            <MinusIcon className='w-4 h-4' />
          </button>
          <span className='text-2xl font-bold w-8 text-center'>{quantity}</span>
          <button
            onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
            className='w-9 h-9 rounded-full border border-gray-700 flex items-center justify-center hover:border-primary transition cursor-pointer'
          >
            <PlusIcon className='w-4 h-4' />
          </button>
        </div>
      </div>

      {/* Total + Book */}
      <div className='border-t border-gray-800 pt-4 mb-4'>
        <div className='flex justify-between items-center'>
          <span className='text-gray-400 text-sm'>Total</span>
          <span className='text-2xl font-bold text-primary'>₹{totalPrice}</span>
        </div>
      </div>

      <button
        onClick={handleBook}
        disabled={loading || remaining <= 0}
        className='w-full py-4 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl transition disabled:opacity-50 cursor-pointer'
      >
        {loading ? 'Redirecting...' : remaining <= 0 ? 'Sold Out' : `Book ${quantity} Ticket${quantity > 1 ? 's' : ''}`}
      </button>

      <p className='text-center text-xs text-gray-600 mt-3'>Secure payment via Stripe</p>
    </div>
  )
}

export default EventBookingPanel


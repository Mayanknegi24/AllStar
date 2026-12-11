import React from 'react'
import { TicketIcon, UtensilsIcon } from 'lucide-react'

const currency = import.meta.env.VITE_CURRENCY || '₹'

const FoodSummary = ({ ticketTotal, foodTotal }) => {
  const grandTotal = ticketTotal + foodTotal

  return (
    <div className='w-full bg-primary/5 border border-primary/20 rounded-xl p-4'>
      <p className='text-sm font-semibold text-gray-300 mb-3'>Order Summary</p>

      <div className='space-y-2 text-sm'>
        <div className='flex items-center justify-between text-gray-300'>
          <span className='flex items-center gap-1.5'>
            <TicketIcon className='w-4 h-4 text-primary' />
            Movie Tickets
          </span>
          <span>{currency}{ticketTotal}</span>
        </div>

        {foodTotal > 0 && (
          <div className='flex items-center justify-between text-gray-300'>
            <span className='flex items-center gap-1.5'>
              <UtensilsIcon className='w-4 h-4 text-primary' />
              Food & Beverages
            </span>
            <span>{currency}{foodTotal}</span>
          </div>
        )}
      </div>

      <div className='mt-3 pt-3 border-t border-white/10 flex items-center justify-between font-bold'>
        <span>Grand Total</span>
        <span className='text-primary text-lg'>{currency}{grandTotal}</span>
      </div>
    </div>
  )
}

export default FoodSummary


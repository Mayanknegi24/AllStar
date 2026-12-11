import React from 'react'
import { ShoppingBagIcon, TrashIcon } from 'lucide-react'

const currency = import.meta.env.VITE_CURRENCY || '₹'

const FoodCart = ({ cartItems, foodItems, onRemoveAll }) => {
  // cartItems: { [foodItemId]: quantity }
  // foodItems: array of FoodItem objects

  const cartEntries = Object.entries(cartItems).filter(([, qty]) => qty > 0)

  const getItem = (id) => foodItems.find((f) => f._id === id)

  const subtotal = cartEntries.reduce((sum, [id, qty]) => {
    const item = getItem(id)
    return sum + (item ? item.price * qty : 0)
  }, 0)

  if (cartEntries.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center h-full py-12 text-gray-500 gap-3'>
        <ShoppingBagIcon className='w-10 h-10 opacity-30' />
        <p className='text-sm text-center'>Your food cart is empty.<br />Add items to get started!</p>
      </div>
    )
  }

  return (
    <div className='flex flex-col h-full'>
      <div className='flex items-center justify-between mb-3'>
        <p className='font-semibold text-sm text-gray-300'>Cart</p>
        <button
          onClick={onRemoveAll}
          className='flex items-center gap-1 text-xs text-red-400 hover:text-red-300 cursor-pointer transition'
        >
          <TrashIcon className='w-3 h-3' />
          Clear
        </button>
      </div>

      <div className='flex-1 overflow-y-auto space-y-2 pr-1'>
        {cartEntries.map(([id, qty]) => {
          const item = getItem(id)
          if (!item) return null
          return (
            <div key={id} className='flex items-center justify-between text-sm py-2 border-b border-white/5'>
              <div className='flex-1 min-w-0 pr-2'>
                <p className='font-medium truncate'>{item.name}</p>
                <p className='text-xs text-gray-400'>{qty} × {currency}{item.price}</p>
              </div>
              <p className='font-semibold text-primary flex-shrink-0'>
                {currency}{item.price * qty}
              </p>
            </div>
          )
        })}
      </div>

      <div className='mt-4 pt-3 border-t border-white/10'>
        <div className='flex items-center justify-between font-semibold'>
          <span className='text-sm text-gray-300'>Food Total</span>
          <span className='text-primary'>{currency}{subtotal}</span>
        </div>
      </div>
    </div>
  )
}

export default FoodCart


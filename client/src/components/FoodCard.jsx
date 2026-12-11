import React from 'react'
import { MinusIcon, PlusIcon, ShoppingBagIcon } from 'lucide-react'

const currency = import.meta.env.VITE_CURRENCY || '₹'

const FoodCard = ({ item, quantity, onAdd, onRemove }) => {
  const isOutOfStock = item.stock === 0

  return (
    <div className={`relative flex flex-col bg-primary/5 border border-primary/15 rounded-xl overflow-hidden transition hover:border-primary/40 ${isOutOfStock ? 'opacity-60' : ''}`}>
      {/* Food Image */}
      <div className='relative h-40 w-full overflow-hidden bg-gray-900'>
        {item.image ? (
          <img
            src={item.image}
            alt={item.name}
            className='w-full h-full object-cover'
            onError={(e) => { e.target.style.display = 'none' }}
          />
        ) : (
          <div className='flex items-center justify-center h-full'>
            <ShoppingBagIcon className='w-10 h-10 text-gray-600' />
          </div>
        )}
        {/* Category badge */}
        <span className='absolute top-2 left-2 text-xs px-2 py-0.5 rounded-full bg-black/70 text-primary border border-primary/30'>
          {item.category}
        </span>
        {/* Out of stock overlay */}
        {isOutOfStock && (
          <div className='preserve-dark absolute inset-0 bg-black/60 flex items-center justify-center'>
            <span className='text-xs font-semibold text-red-400 bg-black/80 px-3 py-1 rounded-full'>
              Out of Stock
            </span>
          </div>
        )}
        {/* Quantity badge when items added */}
        {quantity > 0 && (
          <div className='absolute top-2 right-2 bg-primary text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center shadow-lg'>
            {quantity}
          </div>
        )}
      </div>

      {/* Info */}
      <div className='flex flex-col flex-1 p-3 gap-1'>
        <p className='font-semibold text-sm leading-tight'>{item.name}</p>
        {item.description && (
          <p className='text-xs text-gray-400 leading-snug line-clamp-2'>{item.description}</p>
        )}
        {/* Stock info — shown when low */}
        {item.stock > 0 && item.stock <= 10 && (
          <p className='text-xs text-amber-400 mt-auto'>Only {item.stock} left</p>
        )}
      </div>

      {/* Price + Controls */}
      <div className='flex items-center justify-between px-3 pb-3 mt-auto'>
        <p className='font-bold text-primary'>{currency}{item.price}</p>

        {quantity === 0 ? (
          <button
            onClick={onAdd}
            disabled={isOutOfStock}
            className='flex items-center gap-1 px-3 py-1.5 text-xs bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95'
          >
            <PlusIcon className='w-3 h-3' />
            Add
          </button>
        ) : (
          <div className='flex items-center gap-2'>
            <button
              onClick={onRemove}
              className='w-7 h-7 rounded-full border border-primary/60 flex items-center justify-center hover:bg-primary/20 transition cursor-pointer active:scale-95'
            >
              <MinusIcon className='w-3 h-3' />
            </button>
            <span className='w-6 text-center text-sm font-semibold'>{quantity}</span>
            <button
              onClick={onAdd}
              disabled={quantity >= item.stock}
              className='w-7 h-7 rounded-full bg-primary flex items-center justify-center hover:bg-primary-dull transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95'
            >
              <PlusIcon className='w-3 h-3' />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default FoodCard


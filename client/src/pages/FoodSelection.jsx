import React, { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowRightIcon, ShoppingBagIcon } from 'lucide-react'
import { useAppContext } from '../context/AppContext'
import Loading from '../components/Loading'
import BlurCircle from '../components/BlurCircle'
import FoodCard from '../components/FoodCard'
import FoodCategoryFilter from '../components/FoodCategoryFilter'
import FoodCart from '../components/FoodCart'
import FoodSummary from '../components/FoodSummary'

const FoodSelection = () => {
  const { axios, getToken, user } = useAppContext()
  const navigate = useNavigate()
  const { state } = useLocation()

  // State passed from SeatLayout via navigate
  const { showId, selectedSeats, showTime } = state || {}

  const [foodItems, setFoodItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [activeCategory, setActiveCategory] = useState('All')
  // cartItems: { [foodItemId]: quantity }
  const [cartItems, setCartItems] = useState({})

  const currency = import.meta.env.VITE_CURRENCY || '₹'

  // Redirect if navigation state is missing
  useEffect(() => {
    if (!showId || !selectedSeats) {
      toast.error('Invalid navigation — please start from seat selection.')
      navigate('/movies')
    }
  }, [showId, selectedSeats, navigate])

  // Fetch food items
  useEffect(() => {
    const fetchFood = async () => {
      try {
        const { data } = await axios.get('/api/food')
        if (data.success) {
          setFoodItems(data.items)
        } else {
          toast.error(data.message)
        }
      } catch (error) {
        console.error(error)
        toast.error('Failed to load food menu.')
      }
      setIsLoading(false)
    }
    fetchFood()
  }, [axios])

  // Derived: unique categories from loaded items
  const categories = useMemo(
    () => [...new Set(foodItems.map((f) => f.category))].sort(),
    [foodItems]
  )

  // Derived: filtered items by active category
  const filteredItems = useMemo(
    () => activeCategory === 'All' ? foodItems : foodItems.filter((f) => f.category === activeCategory),
    [foodItems, activeCategory]
  )

  // Cart helpers
  const addToCart = (itemId) => {
    const item = foodItems.find((f) => f._id === itemId)
    if (!item) return
    const currentQty = cartItems[itemId] || 0
    if (currentQty >= item.stock) return toast('Not enough stock available.')
    setCartItems((prev) => ({ ...prev, [itemId]: currentQty + 1 }))
  }

  const removeFromCart = (itemId) => {
    setCartItems((prev) => {
      const currentQty = prev[itemId] || 0
      if (currentQty <= 1) {
        const { [itemId]: _, ...rest } = prev
        return rest
      }
      return { ...prev, [itemId]: currentQty - 1 }
    })
  }

  const clearCart = () => setCartItems({})

  // Totals
  const ticketTotal = showTime?.showPrice ? showTime.showPrice * selectedSeats.length : 0
  const foodTotal = Object.entries(cartItems).reduce((sum, [id, qty]) => {
    const item = foodItems.find((f) => f._id === id)
    return sum + (item ? item.price * qty : 0)
  }, 0)

  const hasCartItems = Object.values(cartItems).some((qty) => qty > 0)

  // Build foodItems payload for the API
  const buildFoodPayload = () =>
    Object.entries(cartItems)
      .filter(([, qty]) => qty > 0)
      .map(([foodItemId, quantity]) => ({ foodItemId, quantity }))

  // Checkout (with or without food)
  const handleCheckout = async (withFood) => {
    try {
      if (!user) return toast.error('Please login to proceed.')
      setIsCheckingOut(true)

      const token = await getToken()
      if (!token) {
        setIsCheckingOut(false)
        return toast.error('Please login to continue.')
      }

      const payload = {
        showId,
        selectedSeats,
        foodItems: withFood ? buildFoodPayload() : [],
      }

      const { data } = await axios.post('/api/booking/create', payload, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (data.success) {
        window.location.href = data.url
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setIsCheckingOut(false)
    }
  }

  if (isLoading) return <Loading />

  return (
    <div className='relative px-6 md:px-16 lg:px-28 pt-28 pb-20 min-h-screen'>
      <BlurCircle top='-80px' left='-80px' />
      <BlurCircle bottom='0' right='0' />

      {/* Header */}
      <div className='mb-6'>
        <h1 className='text-2xl font-bold'>
          Add <span className='text-primary'>Food & Drinks</span>
        </h1>
        <p className='text-gray-400 text-sm mt-1'>
          Pre-order snacks for your movie. Collect at the snack counter when you arrive.
        </p>
      </div>

      <div className='flex flex-col lg:flex-row gap-8'>
        {/* ── Left: Menu ── */}
        <div className='flex-1 min-w-0'>
          {/* Category filter */}
          <FoodCategoryFilter
            categories={categories}
            activeCategory={activeCategory}
            onSelect={setActiveCategory}
          />

          {/* Food grid */}
          {filteredItems.length === 0 ? (
            <div className='mt-12 text-center text-gray-500'>
              <ShoppingBagIcon className='w-12 h-12 mx-auto mb-3 opacity-30' />
              <p>No items in this category.</p>
            </div>
          ) : (
            <div className='grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 mt-5'>
              {filteredItems.map((item) => (
                <FoodCard
                  key={item._id}
                  item={item}
                  quantity={cartItems[item._id] || 0}
                  onAdd={() => addToCart(item._id)}
                  onRemove={() => removeFromCart(item._id)}
                />
              ))}
            </div>
          )}
        </div>

        {/* ── Right: Cart + Summary + Actions ── */}
        <div className='lg:w-72 flex-shrink-0'>
          <div className='lg:sticky lg:top-28 flex flex-col gap-4'>
            {/* Cart */}
            <div className='bg-primary/5 border border-primary/20 rounded-xl p-4 min-h-40'>
              <FoodCart
                cartItems={cartItems}
                foodItems={foodItems}
                onRemoveAll={clearCart}
              />
            </div>

            {/* Summary */}
            <FoodSummary ticketTotal={ticketTotal} foodTotal={foodTotal} />

            {/* Checkout buttons */}
            <div className='flex flex-col gap-3'>
              <button
                onClick={() => handleCheckout(true)}
                disabled={!hasCartItems || isCheckingOut}
                className='flex items-center justify-center gap-2 py-3 px-6 bg-primary hover:bg-primary-dull transition rounded-full font-medium text-sm cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed'
              >
                {isCheckingOut ? 'Processing…' : 'Proceed to Checkout'}
                {!isCheckingOut && <ArrowRightIcon strokeWidth={3} className='w-4 h-4' />}
              </button>

              <button
                onClick={() => handleCheckout(false)}
                disabled={isCheckingOut}
                className='py-3 px-6 border border-gray-600 hover:border-gray-400 transition rounded-full font-medium text-sm text-gray-400 hover:text-white cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed'
              >
                Skip Food & Pay {currency}{ticketTotal}
              </button>
            </div>

            <p className='text-xs text-gray-500 text-center'>
              Food orders are non-refundable after payment.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FoodSelection

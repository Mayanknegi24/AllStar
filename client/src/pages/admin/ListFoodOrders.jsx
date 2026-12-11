import React, { useEffect, useState } from 'react'
import { useAppContext } from '../../context/AppContext'
import Title from '../../components/admin/Title'
import Loading from '../../components/Loading'
import toast from 'react-hot-toast'

const STATUS_OPTIONS = ['confirmed', 'preparing', 'ready', 'collected', 'cancelled']

const STATUS_COLORS = {
  pending: 'bg-gray-500/20 text-gray-400',
  confirmed: 'bg-blue-500/20 text-blue-400',
  preparing: 'bg-yellow-500/20 text-yellow-400',
  ready: 'bg-green-500/20 text-green-400',
  collected: 'bg-gray-400/20 text-gray-400',
  cancelled: 'bg-red-500/20 text-red-400',
}

const currency = import.meta.env.VITE_CURRENCY || '₹'

const ListFoodOrders = () => {
  const { axios, getToken, user } = useAppContext()

  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)

  const fetchOrders = async () => {
    try {
      const token = await getToken()
      if (!token) return
      const { data } = await axios.get('/api/admin/food-orders', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (data.success) setOrders(data.orders)
    } catch (error) {
      console.error(error)
    }
    setIsLoading(false)
  }

  useEffect(() => {
    if (user) fetchOrders()
  }, [user])

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      setUpdatingId(orderId)
      const token = await getToken()
      const { data } = await axios.patch(
        `/api/admin/food-order/${orderId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (data.success) {
        toast.success(`Status updated to "${newStatus}"`)
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? { ...o, status: newStatus } : o))
        )
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setUpdatingId(null)
    }
  }

  const formatDate = (date) =>
    new Date(date).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

  if (isLoading) return <Loading />

  return (
    <>
      <Title text1='Food' text2='Orders' />

      <div className='max-w-6xl mt-6 overflow-x-auto'>
        <table className='w-full border-collapse rounded-md overflow-hidden text-sm text-nowrap'>
          <thead>
            <tr className='bg-primary/20 text-left text-white'>
              <th className='p-2 font-medium pl-4'>Pickup Code</th>
              <th className='p-2 font-medium'>User</th>
              <th className='p-2 font-medium'>Items</th>
              <th className='p-2 font-medium'>Subtotal</th>
              <th className='p-2 font-medium'>Date</th>
              <th className='p-2 font-medium'>Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order._id} className='border-b border-primary/10 bg-primary/5 even:bg-primary/10 align-top'>
                <td className='p-2 pl-4'>
                  <span className='font-mono font-bold text-primary text-base tracking-widest'>
                    {order.pickupCode}
                  </span>
                </td>
                <td className='p-2 text-gray-300'>{order.userId}</td>
                <td className='p-2'>
                  <div className='flex flex-col gap-0.5'>
                    {order.items.map((item, idx) => (
                      <span key={idx} className='text-gray-300'>
                        {item.quantity}× {item.name}
                        <span className='text-gray-500 ml-1'>{currency}{item.price * item.quantity}</span>
                      </span>
                    ))}
                  </div>
                </td>
                <td className='p-2 font-semibold text-primary'>{currency}{order.subtotal}</td>
                <td className='p-2 text-gray-400'>{formatDate(order.createdAt)}</td>
                <td className='p-2'>
                  <div className='flex items-center gap-2'>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[order.status] || ''}`}>
                      {order.status}
                    </span>
                    <select
                      value={order.status}
                      disabled={updatingId === order._id}
                      onChange={(e) => handleStatusChange(order._id, e.target.value)}
                      className='text-xs bg-white/5 border border-gray-600 rounded px-2 py-1 cursor-pointer outline-none focus:border-primary disabled:opacity-50'
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s} className='bg-gray-900'>
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className='p-8 text-center text-gray-500'>
                  No food orders yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}

export default ListFoodOrders


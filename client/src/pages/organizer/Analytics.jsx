import React, { useEffect, useState } from 'react'
import { useAppContext } from '../../context/AppContext'
import Loading from '../../components/Loading'
import { BarChart3Icon, TicketIcon, IndianRupeeIcon, UsersIcon, CalendarIcon } from 'lucide-react'

const StatCard = ({ icon: Icon, label, value, sub, color = 'text-primary' }) => (
  <div className='bg-gray-900 border border-gray-800 rounded-2xl p-6'>
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color === 'text-primary' ? 'bg-primary/10' : `bg-${color.split('-')[1]}-500/10`}`}>
      {Icon && <Icon className={`w-5 h-5 ${color}`} />}
    </div>
    <p className='text-sm text-gray-400 mb-1'>{label}</p>
    <p className='text-2xl font-bold'>{value}</p>
    {sub && <p className='text-xs text-gray-500 mt-1'>{sub}</p>}
  </div>
)

const Analytics = () => {
  const { axios, getToken } = useAppContext()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const token = await getToken()
        const { data: res } = await axios.get('/api/organizer/analytics', {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (res.success) setData(res)
      } catch (error) {
        console.error(error)
      } finally {
        setLoading(false)
      }
    }
    fetchAnalytics()
  }, [])

  if (loading) return <Loading />

  const { summary, events = [] } = data || {}

  return (
    <div className='p-6'>
      <div className='flex items-center gap-3 mb-8'>
        <BarChart3Icon className='w-8 h-8 text-primary' />
        <h1 className='text-3xl font-bold'>Analytics</h1>
      </div>

      {/* Stats */}
      <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-10'>
        <StatCard icon={CalendarIcon} label='Total Events' value={summary?.totalEvents || 0} />
        <StatCard icon={TicketIcon} label='Tickets Sold' value={summary?.totalTicketsSold?.toLocaleString() || 0} />
        <StatCard icon={IndianRupeeIcon} label='Total Revenue' value={`₹${(summary?.totalRevenue || 0).toLocaleString()}`} color='text-green-400' />
        <StatCard icon={UsersIcon} label='Remaining Seats' value={summary?.totalRemaining?.toLocaleString() || 0} color='text-blue-400' />
      </div>

      {/* Events Table */}
      <div className='bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden'>
        <div className='p-5 border-b border-gray-800'>
          <h2 className='text-lg font-semibold'>Events by Registrations</h2>
        </div>
        {events.length === 0 ? (
          <p className='text-gray-500 text-center py-12'>No events yet.</p>
        ) : (
          <table className='w-full text-sm'>
            <thead className='bg-gray-800 text-gray-400'>
              <tr>
                <th className='p-4 text-left font-medium'>#</th>
                <th className='p-4 text-left font-medium'>Event</th>
                <th className='p-4 text-left font-medium'>Category</th>
                <th className='p-4 text-right font-medium'>Sold</th>
                <th className='p-4 text-right font-medium'>Capacity</th>
                <th className='p-4 text-right font-medium'>Revenue</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-gray-800'>
              {events.map((event, idx) => (
                <tr key={event._id} className='hover:bg-gray-800/50'>
                  <td className='p-4 text-gray-500'>#{idx + 1}</td>
                  <td className='p-4'>
                    <p className='font-medium line-clamp-1'>{event.title}</p>
                    <p className='text-xs text-gray-500'>
                      {new Date(event.eventDateTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </td>
                  <td className='p-4 text-gray-400 text-xs'>{event.category}</td>
                  <td className='p-4 text-right font-bold'>{event.sold}</td>
                  <td className='p-4 text-right text-gray-400'>{event.capacity}</td>
                  <td className='p-4 text-right text-green-400 font-medium'>₹{event.revenue.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export default Analytics


import React, { useEffect } from 'react'
import { Outlet, useNavigate, Link } from 'react-router-dom'
import { useUser } from '@clerk/clerk-react'
import OrganizerSidebar from '../../components/organizer/OrganizerSidebar'
import Loading from '../../components/Loading'
import ThemeToggle from '../../components/ThemeToggle'

const OrganizerLayout = () => {
  const { user, isLoaded } = useUser()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isLoaded) return
    const role = user?.publicMetadata?.role
    if (!user || (role !== 'organizer' && role !== 'admin')) {
      navigate('/')
    }
  }, [user, isLoaded, navigate])

  if (!isLoaded) return <Loading />

  return (
    <div className='min-h-screen flex flex-col'>
      <div className='flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-black/40 backdrop-blur'>
        <Link to='/' className='font-bold text-lg hover:opacity-80 transition'>
          <span className='text-primary'>All</span>Star <span className='text-gray-400 font-normal'>· Organizer</span>
        </Link>
        <div className='flex items-center gap-4'>
          <ThemeToggle />
          <Link to='/' className='text-sm text-gray-400 hover:text-white transition underline underline-offset-4'>
            Back to Home
          </Link>
          <p className='text-sm font-medium text-white border-l border-gray-700 pl-4'>{user?.fullName}</p>
        </div>
      </div>

      <div className='flex flex-1'>
        <OrganizerSidebar />
        <div className='flex-1 overflow-y-auto'>
          <Outlet />
        </div>
      </div>
    </div>
  )
}

export default OrganizerLayout


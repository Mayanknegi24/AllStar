import React from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboardIcon, CalendarIcon, PlusCircleIcon, BarChart3Icon } from 'lucide-react'

const NAV_LINKS = [
  { name: 'My Events',     path: '/organizer/events',    icon: CalendarIcon },
  { name: 'Create Event',  path: '/organizer/events/new', icon: PlusCircleIcon },
  { name: 'Analytics',     path: '/organizer/analytics',  icon: BarChart3Icon },
]

const OrganizerSidebar = () => (
  <div className='h-[calc(100vh-64px)] flex flex-col pt-8 max-w-13 md:max-w-56 w-full border-r border-gray-300/20 text-sm'>
    <div className='px-4 mb-6 max-md:hidden'>
      <p className='text-xs text-gray-500 uppercase tracking-widest font-semibold mb-1'>Organizer</p>
      <p className='text-base font-semibold'>Dashboard</p>
    </div>

    <div className='w-full'>
      {NAV_LINKS.map((link, idx) => (
        <NavLink
          key={idx}
          to={link.path}
          end={link.path === '/organizer/events'}
          className={({ isActive }) =>
            `relative flex items-center max-md:justify-center gap-2 w-full py-2.5 min-md:pl-8 text-gray-400 hover:text-white transition
             ${isActive ? 'bg-primary/15 text-primary' : ''}`
          }
        >
          {({ isActive }) => (
            <>
              <link.icon className='w-5 h-5' />
              <p className='max-md:hidden'>{link.name}</p>
              <span className={`w-1.5 h-10 rounded-l right-0 absolute ${isActive ? 'bg-primary' : ''}`} />
            </>
          )}
        </NavLink>
      ))}
    </div>
  </div>
)

export default OrganizerSidebar


import React, { useState } from 'react'
import { ClockIcon, ChevronDownIcon, ChevronUpIcon } from 'lucide-react'

const EventScheduleAccordion = ({ schedule }) => {
  const [open, setOpen] = useState(true)

  if (!schedule || schedule.length === 0) return null

  const formatTime = (dt) =>
    new Date(dt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })

  return (
    <div className='bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden'>
      <button
        onClick={() => setOpen(o => !o)}
        className='w-full flex items-center justify-between p-5 text-left hover:bg-gray-800/50 transition cursor-pointer'
      >
        <h3 className='font-bold text-lg flex items-center gap-2'>
          <ClockIcon className='w-5 h-5 text-primary' /> Event Schedule
        </h3>
        {open ? <ChevronUpIcon className='w-5 h-5 text-gray-400' /> : <ChevronDownIcon className='w-5 h-5 text-gray-400' />}
      </button>

      {open && (
        <div className='px-5 pb-5'>
          <div className='relative ml-4'>
            {/* Timeline line */}
            <div className='absolute left-0 top-0 bottom-0 w-px bg-gray-700' />

            <div className='space-y-6'>
              {schedule.map((item, idx) => (
                <div key={item._id || idx} className='relative pl-6'>
                  {/* Timeline dot */}
                  <div className='absolute left-0 top-1.5 w-2 h-2 rounded-full bg-primary -translate-x-1/2' />

                  <p className='text-xs text-primary font-semibold mb-0.5'>
                    {formatTime(item.startTime)}
                    {item.endTime && ` – ${formatTime(item.endTime)}`}
                  </p>
                  <p className='font-semibold text-white'>{item.title}</p>
                  {item.description && (
                    <p className='text-sm text-gray-400 mt-1'>{item.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default EventScheduleAccordion


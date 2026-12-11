import React from 'react'
import { assets } from '../assets/assets'
import { ArrowRight, CalendarIcon, ClockIcon } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const HeroSection = () => {

    const navigate = useNavigate()

    return (
      <div className='preserve-dark relative flex flex-col items-start justify-center gap-4 px-6 md:px-16 lg:px-36 bg-[url("/backgroundImage.png")] bg-cover bg-center h-screen text-white'>
      <div className='pointer-events-none absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-transparent' />

      <img src={assets.marvelLogo} alt="" className="relative z-10 max-h-11 lg:h-11 mt-20"/>

      <h1 className='relative z-10 font-semibold max-w-110'>
        <span className='text-5xl md:text-[70px] md:leading-18'>
          SPIDER-MAN
        </span>
        <br />
        <span className='text-3xl md:text-[42px] md:leading-12 block text-center'>
          BRAND NEW DAY
        </span>
      </h1>

      <div className='relative z-10 flex items-center gap-4 text-gray-300'>
        <span>Action | Adventure | Fantasy</span>
        <div className='flex items-center gap-1'>
            <CalendarIcon className='w-4.5 h-4.5'/> 2026
        </div>
        <div className='flex items-center gap-1'>
            <ClockIcon className='w-4.5 h-4.5'/> 2h 25m
        </div>
      </div>
      <p className='relative z-10 max-w-md text-gray-300'>Peter Parker faces a new threat while trying to protect New York City and the people he loves, as a dangerous new chapter begins in his life as Spider-Man.</p>
      <button onClick={()=> navigate('/movies')} className='relative z-10 flex items-center gap-1 px-6 py-3 text-sm bg-primary hover:bg-primary-dull text-white transition rounded-full font-medium cursor-pointer'>
         Explore Movies
         <ArrowRight className="w-5 h-5"/>
      </button>
    </div>
  )
}

export default HeroSection

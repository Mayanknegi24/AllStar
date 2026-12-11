import React from 'react'
import { MoonIcon, SunIcon } from 'lucide-react'
import { useAppContext } from '../context/AppContext'

const ThemeToggle = ({ className = '' }) => {
  const { theme, toggleTheme } = useAppContext()
  const isLight = theme === 'light'

  return (
    <button
      type='button'
      onClick={toggleTheme}
      aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      className={`p-2 rounded-full border transition cursor-pointer flex items-center justify-center ${
        isLight
          ? 'bg-white/90 border-slate-200 text-slate-800 hover:bg-slate-100 shadow-sm'
          : 'bg-white/10 border-white/15 text-amber-300 hover:bg-white/20'
      } ${className}`}
    >
      {isLight ? <MoonIcon className='w-4 h-4' /> : <SunIcon className='w-4 h-4' />}
    </button>
  )
}

export default ThemeToggle


import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../../assets/assets'
import ThemeToggle from '../ThemeToggle'

const AdminNavbar = () => {
  return (
    <div className='flex items-center justify-between px-6 md:px-10 h-16 border-b border-gray-300/30'>
      <Link to="/">
      <img src={assets.logo} alt="logo" className="w-64 h-auto brand-logo"/>
      </Link>
      <ThemeToggle />
    </div>
  )
}

export default AdminNavbar

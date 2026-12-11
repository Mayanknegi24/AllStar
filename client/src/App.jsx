import React from 'react'
import Navbar from './components/Navbar'
import { Route, Routes, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import Movies from './pages/Movies'
import MovieDetails from './pages/MovieDetails'
import SeatLayout from './pages/SeatLayout'
import MyBookings from './pages/MyBookings'
import Favorite from './pages/Favorite'
import FoodSelection from './pages/FoodSelection'
import Events from './pages/Events'
import EventDetails from './pages/EventDetails'
import { Toaster } from 'react-hot-toast'
import Footer from './components/Footer'
import Layout from './pages/admin/Layout'
import Dashboard from './pages/admin/Dashboard'
import AddShows from './pages/admin/AddShows'
import ListShows from './pages/admin/ListShows'
import ListBookings from './pages/admin/ListBookings'
import ManageFoodItems from './pages/admin/ManageFoodItems'
import ListFoodOrders from './pages/admin/ListFoodOrders'
import TicketScanner from './pages/admin/TicketScanner'
import ManageReviews from './pages/admin/ManageReviews'
import ManageUsers from './pages/admin/ManageUsers'
import OrganizerLayout from './pages/organizer/Layout'
import MyEvents from './pages/organizer/MyEvents'
import EventForm from './pages/organizer/EventForm'
import Analytics from './pages/organizer/Analytics'
import { useAppContext } from './context/AppContext'
import { SignIn } from '@clerk/clerk-react'
import Loading from './components/Loading'

const App = () => {

  const isAdminRoute = useLocation().pathname.startsWith('/admin')
  const isOrganizerRoute = useLocation().pathname.startsWith('/organizer')

  const { user, theme } = useAppContext()

  return (
    <>
      <Toaster
        toastOptions={{
          style: theme === 'light'
            ? { background: '#ffffff', color: '#0f172a', border: '1px solid #e2e8f0' }
            : { background: '#18181b', color: '#ffffff', border: '1px solid #27272a' },
        }}
      />
      {!isAdminRoute && !isOrganizerRoute && <Navbar/>}
      <Routes>
        <Route path='/' element={<Home/>} />
        <Route path='/movies' element={<Movies/>} />
        <Route path='/movies/:id' element={<MovieDetails/>} />
        <Route path='/movies/:id/:date' element={<SeatLayout/>} />
        <Route path='/food/:showId' element={<FoodSelection/>} />
        <Route path='/my-bookings' element={<MyBookings/>} />
        <Route path='/loading/:nextUrl' element={<Loading/>} />
        <Route path='/favorite' element={<Favorite/>} />

        {/* Events */}
        <Route path='/events' element={<Events/>} />
        <Route path='/events/:id' element={<EventDetails/>} />

        {/* Admin */}
        <Route path='/admin/*' element={user ? <Layout/> : (
          <div className='min-h-screen flex justify-center items-center'>
            <SignIn fallbackRedirectUrl={'/admin'} />
          </div>
        )}>
          <Route index element={<Dashboard/>}/>
          <Route path="add-shows" element={<AddShows/>}/>
          <Route path="shows" element={<ListShows/>}/>
          <Route path="list-shows" element={<ListShows/>}/>
          <Route path="list-bookings" element={<ListBookings/>}/>
          <Route path="food-items" element={<ManageFoodItems/>}/>
          <Route path="food-orders" element={<ListFoodOrders/>}/>
          <Route path="scanner" element={<TicketScanner/>}/>
          <Route path="reviews" element={<ManageReviews/>}/>
          <Route path="users" element={<ManageUsers/>}/>
        </Route>

        {/* Organizer */}
        <Route path='/organizer/*' element={<OrganizerLayout/>}>
          <Route path="events" element={<MyEvents/>}/>
          <Route path="events/new" element={<EventForm/>}/>
          <Route path="events/edit/:id" element={<EventForm/>}/>
          <Route path="analytics" element={<Analytics/>}/>
        </Route>
      </Routes>
       {!isAdminRoute && !isOrganizerRoute && <Footer />}
    </>
  )
}

export default App


import { PlayCircleIcon, SparklesIcon, StarIcon } from 'lucide-react'
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import timeFormat from '../lib/timeFormat'
import { useAppContext } from '../context/AppContext'
import { formatGenres } from '../lib/movieGenres'
import TrailerModal from './TrailerModal'

const MovieCard = ({movie, reason}) => {

    const navigate = useNavigate()
    const {image_base_url} = useAppContext()
    const [isTrailerOpen, setIsTrailerOpen] = useState(false)

    const movieYear = movie.release_date ? new Date(movie.release_date).getFullYear() : "Unknown";
    const movieGenres = formatGenres(movie.genres, 2);
    const movieRating = movie.vote_average ? movie.vote_average.toFixed(1) : "0.0";

  return (
    <>
    <div className='flex flex-col justify-between p-3 bg-gray-800 rounded-2xl hover:-translate-y-1 transition duration-300 w-66'>

      <div className='relative'>
        <img onClick={()=> {navigate(`/movies/${movie._id}`); scrollTo(0, 0)}}
         src={image_base_url + movie.backdrop_path} alt="" className='rounded-lg h-52 w-full object-cover object-right-bottom cursor-pointer'/>
        <button
          type='button'
          onClick={(e) => {
            e.stopPropagation()
            setIsTrailerOpen(true)
          }}
          title='Watch Trailer'
          className='preserve-dark absolute bottom-2 right-2 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 hover:bg-primary text-white text-xs font-medium backdrop-blur-sm cursor-pointer transition'
        >
          <PlayCircleIcon className='w-3.5 h-3.5' />
          Trailer
        </button>
      </div>

       <p className='font-semibold mt-2 truncate'>{movie.title}</p>

       <p className='text-sm text-gray-400 mt-2'>
        {movieYear} | {movieGenres || "No genre"} | {timeFormat(movie.runtime)}
       </p>

       {reason && (
        <p className='flex items-start gap-1.5 text-xs text-primary/90 mt-2 bg-primary/10 border border-primary/20 rounded-lg px-2.5 py-1.5'>
          <SparklesIcon className='w-3.5 h-3.5 shrink-0 mt-0.5' />
          <span className='line-clamp-2'>{reason}</span>
        </p>
       )}

       <div className='flex items-center justify-between mt-4 pb-3'>
        <button onClick={()=> {navigate(`/movies/${movie._id}`); scrollTo(0, 0)}} className='px-4 py-2 text-xs bg-primary hover:bg-primary-dull text-white transition rounded-full font-medium cursor-pointer'>Buy Tickets</button>

        <p className='flex items-center gap-1 text-sm text-gray-400 mt-1 pr-1'>
            <StarIcon className="w-4 h-4 text-primary fill-primary"/>
            {movieRating}
        </p>
       </div>

    </div>

    <TrailerModal
      isOpen={isTrailerOpen}
      onClose={() => setIsTrailerOpen(false)}
      movieId={movie._id}
      movieTitle={movie.title}
      onBook={() => {
        navigate(`/movies/${movie._id}`)
        scrollTo(0, 0)
      }}
    />
    </>
  )
}

export default MovieCard

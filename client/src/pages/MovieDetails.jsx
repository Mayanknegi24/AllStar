import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import BlurCircle from '../components/BlurCircle'
import { Heart, PlayCircleIcon, StarIcon, CheckCircleIcon } from 'lucide-react'
import timeFormat from '../lib/timeFormat'
import DateSelect from '../components/DateSelect'
import MovieCard from '../components/MovieCard'
import Loading from '../components/Loading'
import TrailerModal from '../components/TrailerModal'
import { useAppContext } from '../context/AppContext'
import toast from 'react-hot-toast'

const MovieDetails = () => {

  const navigate = useNavigate()
  const {id} = useParams()
  const [show, setShow] = useState(null)
  const [isTrailerOpen, setIsTrailerOpen] = useState(false)
  
  // Reviews State
  const [reviews, setReviews] = useState([])
  const [reviewSummary, setReviewSummary] = useState({ averageRating: 0, reviewCount: 0 })
  const [rating, setRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const {shows, axios, getToken, user, fetchFavoriteMovies, favoriteMovies, image_base_url, fetchRecommendations} = useAppContext()

  const handleFavorite = async ()=>{
    try {
      if(!user) return toast.error("Please login to proceed");

      const { data } = await axios.post('/api/user/update-favorite', {movieId: id}, {headers: { Authorization: `Bearer ${await getToken()}` }})

      if(data.success){
        await fetchFavoriteMovies()
        fetchRecommendations()
        toast.success(data.message)
      }
    } catch (error) {
      console.log(error)
    }
  }

  const fetchReviews = async () => {
    try {
      const [summaryRes, listRes] = await Promise.all([
        axios.get(`/api/reviews/${id}/summary`),
        axios.get(`/api/reviews/${id}`)
      ])
      if(summaryRes.data.success) setReviewSummary(summaryRes.data)
      if(listRes.data.success) setReviews(listRes.data.reviews)
    } catch (error) {
      console.error(error)
    }
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if(!user) return toast.error("Please login to write a review")
    setSubmittingReview(true)
    try {
      const token = await getToken()
      const { data } = await axios.post('/api/reviews', 
        { movieId: id, rating, reviewText },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if(data.success) {
        toast.success(data.message)
        setReviewText('')
        fetchReviews() // Refresh reviews
        fetchRecommendations()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to submit review")
    } finally {
      setSubmittingReview(false)
    }
  }
  
  useEffect(()=>{
    const getShow = async ()=>{
      try {
        const { data } = await axios.get(`/api/show/${id}`)
        if(data.success){
          setShow(data)
        }
      } catch (error) {
        console.log(error)
      }
    }

    getShow()
    fetchReviews()
  },[axios, id])

  useEffect(()=>{
    if(user){
      fetchFavoriteMovies()
    }
  }, [fetchFavoriteMovies, user])

  // Helper to render stars
  const renderStars = (ratingValue) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <StarIcon key={i} className={`w-4 h-4 ${i < ratingValue ? 'fill-primary text-primary' : 'text-gray-600'}`} />
    ))
  }

  return show ? (
    <div className='px-6 md:px-16 lg:px-40 pt-30 md:pt-50'>
      <div className='flex flex-col md:flex-row gap-8 max-w-6xl mx-auto'>

        <img src={image_base_url + show.movie.poster_path} alt="" className='max-md:mx-auto rounded-xl h-104 max-w-70 object-cover'/>

        <div className='relative flex flex-col gap-3'>
          <BlurCircle top="-100px" left="-100px"/>
          <p className='text-primary'>ENGLISH</p>
          <h1 className='text-4xl font-semibold max-w-96 text-balance'>{show.movie.title}</h1>
          <div className='flex items-center gap-6 mt-1 mb-2'>
            {/* User Reviews */}
            <div className='flex items-center gap-2'>
              <div className='flex'>{renderStars(Math.round(reviewSummary.averageRating))}</div>
              <span className='font-semibold text-lg ml-1'>{reviewSummary.averageRating || 'New'}</span>
              <span className='text-gray-400 text-sm'>({reviewSummary.reviewCount} Reviews)</span>
            </div>
          </div>

          <p className='text-gray-400 mt-2 text-sm leading-tight max-w-xl'>{show.movie.overview}</p>

          <p>
            {timeFormat(show.movie.runtime)} • {show.movie.genres.map(genre => genre?.name).filter(Boolean).join(", ") || "No genre"} • {show.movie.release_date.split("-")[0]}
          </p>

          <div className='flex items-center flex-wrap gap-4 mt-4'>
            <button
              type='button'
              onClick={() => setIsTrailerOpen(true)}
              className='flex items-center gap-2 px-7 py-3 text-sm bg-gray-800 hover:bg-gray-900 border border-gray-700 transition rounded-md font-medium cursor-pointer active:scale-95'
            >
              <PlayCircleIcon className="w-5 h-5 text-primary"/>
              Watch Trailer
            </button>
            <a href="#dateSelect" className='px-10 py-3 text-sm bg-primary hover:bg-primary-dull text-white transition rounded-md font-medium cursor-pointer active:scale-95'>Buy Tickets</a>
            <button onClick={handleFavorite} className='bg-gray-700 p-2.5 rounded-full transition cursor-pointer active:scale-95'>
              <Heart className={`w-5 h-5 ${favoriteMovies.find(movie => movie._id === id) ? 'fill-primary text-primary' : ""} `}/>
            </button>
          </div>
        </div>
      </div>

      <DateSelect dateTime={show.dateTime} id={id}/>

      <p className='text-lg font-medium mt-20'>Your Favorite Cast</p>
      <div className='overflow-x-auto no-scrollbar mt-8 pb-4'>
        <div className='flex items-center gap-4 w-max px-4'>
          {show.movie.casts.slice(0,12).map((cast,index)=> (
            <div key={index} className='flex flex-col items-center text-center'>
              <img src={image_base_url + cast.profile_path} alt="" className='rounded-full h-20 md:h-20 aspect-square object-cover'/>
              <p className='font-medium text-xs mt-3'>{cast.name}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Reviews Section */}
      <div className='mt-20 border-t border-gray-800 pt-10'>
        <h2 className='text-2xl font-bold mb-8'>User Reviews</h2>
        
        <div className='grid grid-cols-1 md:grid-cols-3 gap-8'>
          <div className='md:col-span-2 space-y-6'>
            {reviews.length > 0 ? reviews.map(review => (
              <div key={review._id} className='bg-gray-900/50 p-6 rounded-2xl border border-gray-800'>
                <div className='flex items-center gap-4 mb-4'>
                  <div className='w-12 h-12 bg-gray-800 rounded-full overflow-hidden flex items-center justify-center text-xl font-bold'>
                    {review.user?.image ? (
                      <img src={review.user.image} alt="User" className="w-full h-full object-cover" />
                    ) : (
                      review.user?.name?.charAt(0) || 'U'
                    )}
                  </div>
                  <div>
                    <h4 className='font-medium text-white flex items-center gap-2'>
                      {review.user?.name}
                      {review.verifiedViewer && (
                         <span className='flex items-center gap-1 text-[10px] text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold'>
                           <CheckCircleIcon className='w-3 h-3' /> Verified Viewer
                         </span>
                      )}
                    </h4>
                    <div className='flex items-center gap-2 text-xs text-gray-400 mt-1'>
                      <div className='flex'>{renderStars(review.rating)}</div>
                      <span>• {new Date(review.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                <p className='text-gray-300 text-sm leading-relaxed'>{review.reviewText}</p>
              </div>
            )) : (
              <div className='text-center py-10 bg-gray-900/50 rounded-2xl border border-gray-800'>
                <p className='text-gray-400'>No reviews yet. Be the first to share your experience!</p>
              </div>
            )}
          </div>

          <div>
            <div className='bg-gray-900 p-6 rounded-2xl border border-gray-800 sticky top-24'>
              <h3 className='text-lg font-semibold mb-4'>Write a Review</h3>
              {user ? (
                <form onSubmit={handleReviewSubmit}>
                  <div className='mb-4 flex gap-1 justify-center py-2'>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button 
                        key={star} 
                        type="button" 
                        onClick={() => setRating(star)}
                        className='transition-transform hover:scale-110 focus:outline-none cursor-pointer'
                      >
                        <StarIcon className={`w-8 h-8 ${rating >= star ? 'fill-primary text-primary' : 'text-gray-600'}`} />
                      </button>
                    ))}
                  </div>
                  <textarea 
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share your thoughts about this movie..."
                    className='w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-sm min-h-32 mb-4 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition resize-none'
                    required
                  ></textarea>
                  <button 
                    type="submit" 
                    disabled={submittingReview}
                    className='w-full py-3 bg-primary text-white font-medium rounded-lg hover:bg-primary-dull disabled:opacity-50 transition cursor-pointer'
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                  <p className='text-xs text-center text-gray-500 mt-4'>Only verified buyers can leave a review.</p>
                </form>
              ) : (
                <div className='text-center py-6'>
                  <p className='text-sm text-gray-400 mb-4'>Please log in to write a review.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <p className='text-lg font-medium mt-20 mb-8'>You May Also Like</p>
      <div className='flex flex-wrap max-sm:justify-center gap-8'>
          {shows.slice(0,4).map((movie, index)=> (
            <MovieCard key={index} movie={movie}/>
          ))}
      </div>
      <div className='flex justify-center mt-20'>
          <button onClick={()=> {navigate('/movies'); scrollTo(0,0)}} className='px-10 py-3 text-sm bg-primary hover:bg-primary-dull text-white transition rounded-md font-medium cursor-pointer'>Show more</button>
      </div>

      <TrailerModal
        isOpen={isTrailerOpen}
        onClose={() => setIsTrailerOpen(false)}
        movieId={id}
        movieTitle={show.movie.title}
        onBook={() => document.getElementById('dateSelect')?.scrollIntoView({ behavior: 'smooth' })}
      />

    </div>
  ) : <Loading />
}

export default MovieDetails

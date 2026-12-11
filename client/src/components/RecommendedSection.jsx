import React, { useState } from 'react'
import { SparklesIcon, SendIcon, XIcon, RefreshCwIcon } from 'lucide-react'
import toast from 'react-hot-toast'
import MovieCard from './MovieCard'
import { useAppContext } from '../context/AppContext'

const MOOD_PRESETS = [
  'Thrilling & Dark',
  'Fun & Lighthearted',
  'Epic Adventure',
  'Family Night',
  'Movies under ₹200',
]

const RecommendedSection = ({ compact = false }) => {
  const {
    axios,
    user,
    shows,
    recommendations,
    recommendationSource,
    hasPersonalSignals,
    recommendationsLoading,
    fetchRecommendations,
  } = useAppContext()

  const [moodInput, setMoodInput] = useState('')
  const [moodLoading, setMoodLoading] = useState(false)
  const [moodResults, setMoodResults] = useState(null)
  const [moodSource, setMoodSource] = useState(null)
  const [activeMood, setActiveMood] = useState('')

  const handleMoodSubmit = async (customMood) => {
    const query = (typeof customMood === 'string' ? customMood : moodInput).trim()
    if (!query) {
      return toast.error('Write how you are feeling or what vibe you want')
    }
    if (typeof customMood === 'string') {
      setMoodInput(customMood)
    }

    setMoodLoading(true)
    try {
      const { data } = await axios.post('/api/show/mood-recommend', { mood: query })
      if (data.success) {
        setMoodResults(data.recommendations || [])
        setMoodSource(data.source || 'mood-match')
        setActiveMood(query)
      } else {
        toast.error(data.message || 'Could not match your mood')
      }
    } catch (error) {
      console.error(error)
      toast.error('Failed to get mood recommendations')
    } finally {
      setMoodLoading(false)
    }
  }

  const clearMood = () => {
    setMoodInput('')
    setMoodResults(null)
    setMoodSource(null)
    setActiveMood('')
  }

  if (!shows.length && !recommendations.length) {
    return null
  }

  const isMoodMode = moodResults !== null
  const isLoadingGrid = moodLoading || (!isMoodMode && user && recommendationsLoading && !recommendations.length)
  const displayedItems = isMoodMode ? moodResults : (user ? recommendations : [])

  const sectionTitle = isMoodMode
    ? `Movies for "${activeMood}"`
    : 'Recommended For You'

  const badgeLabel = isMoodMode
    ? (moodSource === 'gemini' ? 'AI Mood Match' : 'Mood Match')
    : (recommendationSource === 'gemini'
        ? 'AI Personalized Picks'
        : hasPersonalSignals
          ? 'Based on Your Activity'
          : 'Top Rated Picks')

  return (
    <div className={compact ? 'mb-14' : 'px-6 md:px-16 lg:px-24 xl:px-44 pt-20 overflow-hidden'}>
      {/* Mood Prompt Box */}
      <div className='bg-primary/10 border border-primary/25 rounded-2xl p-5 mb-8'>
        <div className='flex flex-wrap items-center justify-between gap-2 mb-2'>
          <div className='flex items-center gap-2'>
            <SparklesIcon className='w-5 h-5 text-primary' />
            <h2 className='text-base md:text-lg font-medium text-gray-100'>
              Not sure what to watch? Tell AI your mood
            </h2>
          </div>
          {!user && !isMoodMode && (
            <span className='text-xs text-gray-400'>
              Sign in for personalized picks from your history
            </span>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleMoodSubmit()
          }}
          className='flex flex-col sm:flex-row gap-3 mt-3'
        >
          <input
            type='text'
            value={moodInput}
            onChange={(e) => setMoodInput(e.target.value)}
            placeholder="e.g. 'feeling stressed, want something fun' or 'scary movie night under ₹200'"
            className='flex-1 bg-gray-900/90 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-400 focus:border-primary outline-none transition'
          />
          <div className='flex gap-2'>
            <button
              type='submit'
              disabled={moodLoading}
              className='px-5 py-2.5 bg-primary hover:bg-primary-dull text-white text-sm font-medium rounded-xl inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer transition'
            >
              <SendIcon className='w-4 h-4' />
              {moodLoading ? 'Finding...' : 'Recommend'}
            </button>
            {isMoodMode && (
              <button
                type='button'
                onClick={clearMood}
                className='px-3.5 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm rounded-xl inline-flex items-center gap-1 cursor-pointer transition'
                title='Clear mood filter'
              >
                <XIcon className='w-4 h-4' />
                Clear
              </button>
            )}
          </div>
        </form>

        <div className='flex flex-wrap gap-2 mt-3'>
          {MOOD_PRESETS.map((preset) => (
            <button
              key={preset}
              type='button'
              disabled={moodLoading}
              onClick={() => handleMoodSubmit(preset)}
              className={`text-xs px-3 py-1 rounded-full border transition cursor-pointer ${
                activeMood === preset
                  ? 'bg-primary text-white border-primary'
                  : 'bg-gray-900/70 text-gray-300 border-gray-700 hover:border-primary/60'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoadingGrid && (
        <div className='flex flex-wrap max-sm:justify-center gap-8'>
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className='w-66 h-80 rounded-2xl bg-gray-800/70 border border-gray-700/60 animate-pulse p-3'
            >
              <div className='h-52 w-full rounded-lg bg-gray-700/60' />
              <div className='h-4 w-3/4 rounded bg-gray-700/60 mt-3' />
              <div className='h-3 w-1/2 rounded bg-gray-700/50 mt-2' />
            </div>
          ))}
        </div>
      )}

      {/* Empty Mood Match State */}
      {!isLoadingGrid && isMoodMode && displayedItems.length === 0 && (
        <div className='rounded-2xl border border-gray-700/60 bg-gray-900/60 p-6 text-center'>
          <p className='text-sm text-gray-300'>
            No active shows matched &quot;{activeMood}&quot;. Try a broader mood or higher budget.
          </p>
          <button
            type='button'
            onClick={clearMood}
            className='mt-3 px-4 py-1.5 text-xs bg-primary/20 text-primary border border-primary/40 rounded-full hover:bg-primary/30 cursor-pointer transition'
          >
            Reset mood filter
          </button>
        </div>
      )}

      {/* Recommended / Mood Results Grid */}
      {!isLoadingGrid && displayedItems.length > 0 && (
        <>
          <div className='flex flex-wrap items-center justify-between gap-3 mb-6'>
            <div className='flex items-center gap-2.5'>
              <SparklesIcon className='w-5 h-5 text-primary' />
              <h2 className='text-lg font-medium text-gray-200'>{sectionTitle}</h2>
            </div>
            <div className='flex items-center gap-2'>
              <span className='text-xs px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary'>
                {badgeLabel}
              </span>
              {!isMoodMode && user && (
                <button
                  type='button'
                  onClick={fetchRecommendations}
                  className='p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-gray-800 cursor-pointer transition'
                  title='Refresh recommendations'
                >
                  <RefreshCwIcon className='w-4 h-4' />
                </button>
              )}
            </div>
          </div>

          <div className='flex flex-wrap max-sm:justify-center gap-8'>
            {displayedItems.map(({ movie, reason }) => (
              <MovieCard key={movie._id} movie={movie} reason={reason} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default RecommendedSection

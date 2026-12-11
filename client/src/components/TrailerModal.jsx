import React, { useEffect, useState } from 'react'
import { ExternalLinkIcon, PlayCircleIcon, XIcon } from 'lucide-react'
import { useAppContext } from '../context/AppContext'

const TrailerModal = ({ isOpen, onClose, movieId, movieTitle, onBook }) => {
  const { axios } = useAppContext()
  const [loading, setLoading] = useState(false)
  const [trailerData, setTrailerData] = useState(null)

  useEffect(() => {
    if (!isOpen || !movieId) return

    let active = true
    setLoading(true)
    setTrailerData(null)

    axios
      .get(`/api/show/${movieId}/trailer`)
      .then(({ data }) => {
        if (active && data.success) {
          setTrailerData(data)
        }
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [axios, isOpen, movieId])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      onClick={onClose}
      className='preserve-dark fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4'
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className='w-full max-w-4xl rounded-2xl bg-zinc-950 border border-white/15 shadow-2xl overflow-hidden text-white'
      >
        <div className='flex items-center justify-between px-5 py-4 border-b border-white/10'>
          <div className='flex items-center gap-2.5 min-w-0'>
            <PlayCircleIcon className='w-5 h-5 text-primary shrink-0' />
            <h3 className='font-semibold truncate'>
              {movieTitle || trailerData?.title || 'Movie Trailer'} — Official Trailer
            </h3>
          </div>
          <button
            type='button'
            onClick={onClose}
            aria-label='Close trailer'
            className='p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 cursor-pointer transition'
          >
            <XIcon className='w-5 h-5' />
          </button>
        </div>

        <div className='relative aspect-video w-full bg-black flex items-center justify-center'>
          {loading ? (
            <div className='flex flex-col items-center gap-3 text-gray-300'>
              <div className='w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin' />
              <p className='text-sm'>Loading trailer...</p>
            </div>
          ) : trailerData?.embedUrl ? (
            <iframe
              src={trailerData.embedUrl}
              title={`${movieTitle || 'Movie'} Trailer`}
              className='w-full h-full'
              allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
              allowFullScreen
            />
          ) : (
            <div className='text-center px-6 py-10 space-y-4'>
              <p className='text-gray-300 text-sm'>
                Trailer video preview is unavailable right now.
              </p>
              {trailerData?.watchUrl && (
                <a
                  href={trailerData.watchUrl}
                  target='_blank'
                  rel='noreferrer'
                  className='inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-dull text-white text-sm font-medium transition'
                >
                  Watch on YouTube
                  <ExternalLinkIcon className='w-4 h-4' />
                </a>
              )}
            </div>
          )}
        </div>

        <div className='flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-zinc-900/90 border-t border-white/10'>
          {trailerData?.watchUrl ? (
            <a
              href={trailerData.watchUrl}
              target='_blank'
              rel='noreferrer'
              className='inline-flex items-center gap-1.5 text-xs text-gray-300 hover:text-white transition'
            >
              Open on YouTube
              <ExternalLinkIcon className='w-3.5 h-3.5' />
            </a>
          ) : (
            <span />
          )}

          <div className='flex items-center gap-3'>
            <button
              type='button'
              onClick={onClose}
              className='px-4 py-2 text-xs rounded-lg border border-white/15 text-gray-300 hover:bg-white/10 cursor-pointer transition'
            >
              Close
            </button>
            {onBook && (
              <button
                type='button'
                onClick={() => {
                  onClose()
                  onBook()
                }}
                className='px-5 py-2 text-xs font-semibold rounded-lg bg-primary hover:bg-primary-dull text-white cursor-pointer transition'
              >
                Book Tickets Now
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default TrailerModal


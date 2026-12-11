import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppContext } from '../../context/AppContext'
import toast from 'react-hot-toast'
import { PlusIcon, Trash2Icon, SaveIcon, SparklesIcon, Wand2Icon } from 'lucide-react'
import Loading from '../../components/Loading'

const CATEGORIES = ['Concert', 'College Fest', 'Workshop', 'Seminar', 'Sports Event']
const STATUSES = ['draft', 'published', 'completed', 'cancelled']
const AI_IDEA_PRESETS = [
  'College tech fest with coding hackathon and DJ night in Delhi for 400 students',
  'Live indie acoustic music concert in Mumbai for 600 guests',
  'Hands-on AI & React developer workshop in Bangalore for 80 attendees',
]

const emptyTicketType = () => ({ name: '', price: '', capacity: '' })
const emptySchedule = () => ({ title: '', description: '', startTime: '', endTime: '' })

const EventForm = () => {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { axios, getToken } = useAppContext()
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSource, setAiSource] = useState(null)

  const [form, setForm] = useState({
    title: '', description: '', category: CATEGORIES[0],
    venue: '', city: '', image: '',
    eventDateTime: '', capacity: '',
    status: 'draft',
  })
  const [ticketTypes, setTicketTypes] = useState([emptyTicketType()])
  const [schedule, setSchedule] = useState([emptySchedule()])

  useEffect(() => {
    if (!isEdit) return
    const fetchEvent = async () => {
      try {
        const [eventRes, schedRes] = await Promise.all([
          axios.get(`/api/events/${id}`),
          axios.get(`/api/events/${id}/schedule`),
        ])
        if (eventRes.data.success) {
          const e = eventRes.data.event
          setForm({
            title: e.title, description: e.description, category: e.category,
            venue: e.venue, city: e.city, image: e.image,
            eventDateTime: e.eventDateTime?.slice(0, 16),
            capacity: e.capacity, status: e.status,
          })
          setTicketTypes(e.ticketTypes?.length ? e.ticketTypes.map(t => ({
            _id: t._id, name: t.name, price: t.price, capacity: t.capacity
          })) : [emptyTicketType()])
          if (schedRes.data.success && schedRes.data.schedule?.length) {
            setSchedule(schedRes.data.schedule.map(s => ({
              _id: s._id, title: s.title, description: s.description || '',
              startTime: s.startTime?.slice(0, 16) || '',
              endTime: s.endTime?.slice(0, 16) || '',
            })))
          }
        }
      } catch {
        toast.error('Failed to load event')
      } finally {
        setLoading(false)
      }
    }
    fetchEvent()
  }, [id, isEdit])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (ticketTypes.some(t => !t.name || !t.price || !t.capacity)) {
      return toast.error('Please fill all ticket type fields')
    }
    setSaving(true)
    try {
      const token = await getToken()
      const headers = { Authorization: `Bearer ${token}` }

      const payload = {
        ...form,
        capacity: Number(form.capacity),
        ticketTypes: ticketTypes.map(t => ({
          ...t, price: Number(t.price), capacity: Number(t.capacity)
        })),
      }

      let savedEventId = id
      if (isEdit) {
        const { data } = await axios.put(`/api/events/${id}`, payload, { headers })
        if (!data.success) return toast.error(data.message)
        toast.success('Event updated!')
      } else {
        const { data } = await axios.post('/api/events', payload, { headers })
        if (!data.success) return toast.error(data.message)
        savedEventId = data.event._id
        toast.success('Event created!')
      }

      // Save schedule items (new ones only, identified by no _id)
      const newScheduleItems = schedule.filter(s => !s._id && s.title && s.startTime)
      for (const item of newScheduleItems) {
        await axios.post(`/api/events/${savedEventId}/schedule`, {
          title: item.title, description: item.description,
          startTime: item.startTime, endTime: item.endTime || undefined,
        }, { headers })
      }

      navigate('/organizer/events')
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  const handleAiSuggest = async (mode = 'full') => {
    if (!aiPrompt.trim() && !form.title.trim()) {
      return toast.error('Describe your event idea or enter an event title first')
    }
    setAiLoading(true)
    try {
      const token = await getToken()
      const { data } = await axios.post(
        '/api/organizer/ai-suggest',
        {
          prompt: aiPrompt,
          title: form.title,
          category: form.category,
          venue: form.venue,
          city: form.city,
          eventDateTime: form.eventDateTime,
          capacity: form.capacity,
          mode,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      if (!data.success) {
        return toast.error(data.message || 'AI suggestion failed')
      }

      const s = data.suggestion
      setAiSource(data.source)

      if (mode === 'description') {
        setForm((prev) => ({
          ...prev,
          description: s.description || prev.description,
        }))
        toast.success(
          data.source === 'gemini'
            ? 'Description generated with Gemini AI!'
            : 'Description generated!'
        )
        return
      }

      if (mode === 'tickets') {
        if (Array.isArray(s.ticketTypes) && s.ticketTypes.length > 0) {
          setTicketTypes(s.ticketTypes.map((t) => ({
            name: t.name,
            price: String(t.price),
            capacity: String(t.capacity),
          })))
        }
        if (s.capacity && !form.capacity) {
          setForm((prev) => ({ ...prev, capacity: String(s.capacity) }))
        }
        toast.success('Ticket tiers suggested!')
        return
      }

      setForm((prev) => ({
        ...prev,
        title: prev.title.trim() ? prev.title : s.title,
        description: s.description || prev.description,
        category: s.category || prev.category,
        venue: prev.venue.trim() ? prev.venue : s.venue,
        city: prev.city.trim() ? prev.city : s.city,
        eventDateTime: prev.eventDateTime || s.eventDateTime,
        capacity: prev.capacity ? prev.capacity : String(s.capacity || ''),
      }))

      if (Array.isArray(s.ticketTypes) && s.ticketTypes.length > 0) {
        setTicketTypes(s.ticketTypes.map((t) => ({
          name: t.name,
          price: String(t.price),
          capacity: String(t.capacity),
        })))
      }

      if (Array.isArray(s.schedule) && s.schedule.length > 0) {
        setSchedule(s.schedule.map((item) => ({
          title: item.title,
          description: item.description || '',
          startTime: item.startTime || '',
          endTime: item.endTime || '',
        })))
      }

      toast.success(
        data.source === 'gemini'
          ? 'Event details filled with Gemini AI!'
          : 'Event details filled with Smart Assistant!'
      )
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to generate AI suggestions')
    } finally {
      setAiLoading(false)
    }
  }

  const inputCls = 'w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm focus:border-primary outline-none transition'

  if (loading) return <Loading />

  return (
    <div className='p-6 max-w-3xl mx-auto'>
      <h1 className='text-3xl font-bold mb-8'>{isEdit ? 'Edit Event' : 'Create New Event'}</h1>
      <form onSubmit={handleSubmit} className='space-y-8'>

        {/* AI Event Assistant */}
        <section className='bg-primary/10 border border-primary/30 rounded-2xl p-6 space-y-3'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='flex items-center gap-2'>
              <SparklesIcon className='w-5 h-5 text-primary' />
              <h2 className='text-lg font-semibold'>AI Event Assistant</h2>
            </div>
            {aiSource && (
              <span className='text-xs px-2.5 py-1 rounded-full bg-gray-900/80 border border-primary/30 text-gray-300'>
                {aiSource === 'gemini' ? 'Powered by Gemini AI' : 'Smart Template (add GEMINI_API_KEY in server/.env for LLM)'}
              </span>
            )}
          </div>
          <p className='text-xs text-gray-400'>
            Describe your event in one line (e.g. &quot;College tech fest with coding hackathon and DJ night in Delhi for 400 students&quot;) and let AI fill the title, description, ticket tiers, and schedule.
          </p>
          <div className='flex flex-col sm:flex-row gap-3'>
            <input
              type='text'
              className={inputCls}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAiSuggest('full')
                }
              }}
              placeholder='Describe your event idea, target audience, city, or theme...'
            />
            <button
              type='button'
              onClick={() => handleAiSuggest('full')}
              disabled={aiLoading}
              className='shrink-0 px-4 py-2.5 bg-primary text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 hover:bg-primary/90 disabled:opacity-50 cursor-pointer transition'
            >
              <SparklesIcon className='w-4 h-4' />
              {aiLoading ? 'Generating...' : 'Auto-Fill Details'}
            </button>
          </div>
          <div className='flex flex-wrap gap-2 pt-1'>
            {AI_IDEA_PRESETS.map((preset) => (
              <button
                key={preset}
                type='button'
                disabled={aiLoading}
                onClick={() => setAiPrompt(preset)}
                className='text-xs px-2.5 py-1 rounded-full bg-gray-900/70 border border-gray-700 text-gray-300 hover:border-primary/60 cursor-pointer transition'
              >
                {preset.split(' in ')[0]}
              </button>
            ))}
          </div>
        </section>

        {/* Basic Info */}
        <section className='bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4'>
          <h2 className='text-lg font-semibold mb-2'>Event Details</h2>
          <div>
            <label className='block text-sm text-gray-400 mb-1'>Title *</label>
            <input required className={inputCls} value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder='TechFest 2027' />
          </div>
          <div>
            <div className='flex items-center justify-between mb-1'>
              <label className='block text-sm text-gray-400'>Description *</label>
              <button
                type='button'
                onClick={() => handleAiSuggest('description')}
                disabled={aiLoading}
                className='inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 disabled:opacity-50 cursor-pointer transition'
              >
                <Wand2Icon className='w-3.5 h-3.5' />
                {aiLoading ? 'Writing...' : 'Generate with AI'}
              </button>
            </div>
            <textarea required className={`${inputCls} min-h-28 resize-none`} value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder='Tell people what to expect...' />
          </div>
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <label className='block text-sm text-gray-400 mb-1'>Category *</label>
              <select required className={inputCls} value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className='block text-sm text-gray-400 mb-1'>Status</label>
              <select className={inputCls} value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                {STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className='block text-sm text-gray-400 mb-1'>Image URL *</label>
            <input required className={inputCls} value={form.image} onChange={e => setForm({...form, image: e.target.value})} placeholder='https://...' />
          </div>
          {form.image && <img src={form.image} alt="preview" className='h-40 w-full object-cover rounded-xl' />}
        </section>

        {/* Location & Time */}
        <section className='bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4'>
          <h2 className='text-lg font-semibold mb-2'>Location & Time</h2>
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <label className='block text-sm text-gray-400 mb-1'>Venue *</label>
              <input required className={inputCls} value={form.venue} onChange={e => setForm({...form, venue: e.target.value})} placeholder='City Convention Center' />
            </div>
            <div>
              <label className='block text-sm text-gray-400 mb-1'>City *</label>
              <input required className={inputCls} value={form.city} onChange={e => setForm({...form, city: e.target.value})} placeholder='Mumbai' />
            </div>
          </div>
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <label className='block text-sm text-gray-400 mb-1'>Date & Time *</label>
              <input required type='datetime-local' className={inputCls} value={form.eventDateTime} onChange={e => setForm({...form, eventDateTime: e.target.value})} />
            </div>
            <div>
              <label className='block text-sm text-gray-400 mb-1'>Total Capacity *</label>
              <input required type='number' min='1' className={inputCls} value={form.capacity} onChange={e => setForm({...form, capacity: e.target.value})} placeholder='500' />
            </div>
          </div>
        </section>

        {/* Ticket Types */}
        <section className='bg-gray-900 border border-gray-800 rounded-2xl p-6'>
          <div className='flex flex-wrap items-center justify-between gap-2 mb-4'>
            <h2 className='text-lg font-semibold'>Ticket Types</h2>
            <div className='flex items-center gap-4'>
              <button type='button' onClick={() => handleAiSuggest('tickets')} disabled={aiLoading}
                className='flex items-center gap-1 text-xs text-primary hover:text-primary/80 disabled:opacity-50 transition cursor-pointer'>
                <Wand2Icon className='w-3.5 h-3.5' /> AI Suggest Tiers
              </button>
              <button type='button' onClick={() => setTicketTypes([...ticketTypes, emptyTicketType()])}
                className='flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 transition cursor-pointer'>
                <PlusIcon className='w-4 h-4' /> Add Type
              </button>
            </div>
          </div>
          <div className='space-y-3'>
            {ticketTypes.map((t, i) => (
              <div key={i} className='grid grid-cols-[1fr_100px_100px_40px] gap-3 items-start'>
                <input required className={inputCls} placeholder='e.g. General, VIP, Hackathon Pass' value={t.name}
                  onChange={e => { const arr=[...ticketTypes]; arr[i]={...arr[i],name:e.target.value}; setTicketTypes(arr) }} />
                <input required type='number' min='0' className={inputCls} placeholder='Price ₹' value={t.price}
                  onChange={e => { const arr=[...ticketTypes]; arr[i]={...arr[i],price:e.target.value}; setTicketTypes(arr) }} />
                <input required type='number' min='1' className={inputCls} placeholder='Capacity' value={t.capacity}
                  onChange={e => { const arr=[...ticketTypes]; arr[i]={...arr[i],capacity:e.target.value}; setTicketTypes(arr) }} />
                {ticketTypes.length > 1 && (
                  <button type='button' onClick={() => setTicketTypes(ticketTypes.filter((_,j)=>j!==i))}
                    className='mt-0.5 p-2.5 text-red-400 hover:bg-red-500/10 rounded-lg cursor-pointer'>
                    <Trash2Icon className='w-4 h-4' />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Schedule */}
        <section className='bg-gray-900 border border-gray-800 rounded-2xl p-6'>
          <div className='flex items-center justify-between mb-4'>
            <h2 className='text-lg font-semibold'>Schedule <span className='text-gray-500 text-sm font-normal'>(optional)</span></h2>
            <button type='button' onClick={() => setSchedule([...schedule, emptySchedule()])}
              className='flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 transition cursor-pointer'>
              <PlusIcon className='w-4 h-4' /> Add Item
            </button>
          </div>
          <div className='space-y-4'>
            {schedule.map((s, i) => (
              <div key={i} className='grid grid-cols-[1fr_160px_160px_40px] gap-3 items-start'>
                <input className={inputCls} placeholder='Activity title' value={s.title}
                  onChange={e => { const arr=[...schedule]; arr[i]={...arr[i],title:e.target.value}; setSchedule(arr) }} />
                <input type='datetime-local' className={inputCls} value={s.startTime}
                  onChange={e => { const arr=[...schedule]; arr[i]={...arr[i],startTime:e.target.value}; setSchedule(arr) }} />
                <input type='datetime-local' className={inputCls} value={s.endTime}
                  onChange={e => { const arr=[...schedule]; arr[i]={...arr[i],endTime:e.target.value}; setSchedule(arr) }} />
                {schedule.length > 1 && (
                  <button type='button' onClick={() => setSchedule(schedule.filter((_,j)=>j!==i))}
                    className='mt-0.5 p-2.5 text-red-400 hover:bg-red-500/10 rounded-lg cursor-pointer'>
                    <Trash2Icon className='w-4 h-4' />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <button type='submit' disabled={saving}
          className='w-full py-4 bg-primary text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-primary/90 disabled:opacity-50 cursor-pointer transition'>
          <SaveIcon className='w-5 h-5' />
          {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Event'}
        </button>
      </form>
    </div>
  )
}

export default EventForm


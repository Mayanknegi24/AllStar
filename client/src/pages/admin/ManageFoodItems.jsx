import React, { useEffect, useState } from 'react'
import { useAppContext } from '../../context/AppContext'
import Title from '../../components/admin/Title'
import Loading from '../../components/Loading'
import toast from 'react-hot-toast'
import { PencilIcon, PlusIcon, SaveIcon, XIcon } from 'lucide-react'

const currency = import.meta.env.VITE_CURRENCY || '₹'

const EMPTY_FORM = {
  name: '',
  description: '',
  category: '',
  price: '',
  image: '',
  stock: '',
  available: true,
}

const ManageFoodItems = () => {
  const { axios, getToken, user } = useAppContext()

  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)

  const fetchItems = async () => {
    try {
      const token = await getToken()
      if (!token) return
      const { data } = await axios.get('/api/admin/food', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (data.success) setItems(data.items)
    } catch (error) {
      console.error(error)
    }
    setIsLoading(false)
  }

  useEffect(() => {
    if (user) fetchItems()
  }, [user])

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name || !form.category || !form.price || !form.stock) {
      return toast.error('Name, category, price and stock are required.')
    }

    try {
      setSaving(true)
      const token = await getToken()

      const payload = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
      }

      let data
      if (editingId) {
        ;({ data } = await axios.put(`/api/admin/food/${editingId}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        }))
      } else {
        ;({ data } = await axios.post('/api/admin/food/add', payload, {
          headers: { Authorization: `Bearer ${token}` },
        }))
      }

      if (data.success) {
        toast.success(editingId ? 'Food item updated.' : 'Food item added.')
        setForm(EMPTY_FORM)
        setEditingId(null)
        setShowForm(false)
        fetchItems()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (item) => {
    setForm({
      name: item.name,
      description: item.description || '',
      category: item.category,
      price: item.price,
      image: item.image || '',
      stock: item.stock,
      available: item.available,
    })
    setEditingId(item._id)
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleToggleAvailable = async (item) => {
    try {
      const token = await getToken()
      const endpoint = `/api/admin/food/${item._id}`

      let data
      if (item.available) {
        ;({ data } = await axios.delete(endpoint, { headers: { Authorization: `Bearer ${token}` } }))
      } else {
        ;({ data } = await axios.put(endpoint, { available: true }, { headers: { Authorization: `Bearer ${token}` } }))
      }

      if (data.success) {
        toast.success(item.available ? 'Item disabled.' : 'Item enabled.')
        fetchItems()
      } else {
        toast.error(data.message)
      }
    } catch (error) {
      toast.error(error.message)
    }
  }

  const cancelForm = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setShowForm(false)
  }

  if (isLoading) return <Loading />

  return (
    <>
      <Title text1='Manage' text2='Food Items' />

      {/* Add / Edit Form */}
      {showForm ? (
        <form onSubmit={handleSubmit} className='mt-6 max-w-2xl bg-primary/5 border border-primary/20 rounded-xl p-6 space-y-4'>
          <div className='flex items-center justify-between mb-2'>
            <p className='font-semibold'>{editingId ? 'Edit Item' : 'Add New Item'}</p>
            <button type='button' onClick={cancelForm} className='text-gray-400 hover:text-white cursor-pointer'>
              <XIcon className='w-5 h-5' />
            </button>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div>
              <label className='text-xs text-gray-400 mb-1 block'>Name *</label>
              <input name='name' value={form.name} onChange={handleFormChange} required placeholder='e.g. Large Popcorn' className='w-full bg-white/5 border border-gray-600 rounded-md px-3 py-2 text-sm outline-none focus:border-primary' />
            </div>
            <div>
              <label className='text-xs text-gray-400 mb-1 block'>Category *</label>
              <input name='category' value={form.category} onChange={handleFormChange} required placeholder='e.g. Popcorn, Drinks' className='w-full bg-white/5 border border-gray-600 rounded-md px-3 py-2 text-sm outline-none focus:border-primary' />
            </div>
            <div>
              <label className='text-xs text-gray-400 mb-1 block'>Price ({currency}) *</label>
              <input name='price' type='number' min='0' value={form.price} onChange={handleFormChange} required placeholder='250' className='w-full bg-white/5 border border-gray-600 rounded-md px-3 py-2 text-sm outline-none focus:border-primary' />
            </div>
            <div>
              <label className='text-xs text-gray-400 mb-1 block'>Stock *</label>
              <input name='stock' type='number' min='0' value={form.stock} onChange={handleFormChange} required placeholder='100' className='w-full bg-white/5 border border-gray-600 rounded-md px-3 py-2 text-sm outline-none focus:border-primary' />
            </div>
            <div className='sm:col-span-2'>
              <label className='text-xs text-gray-400 mb-1 block'>Image URL</label>
              <input name='image' value={form.image} onChange={handleFormChange} placeholder='https://...' className='w-full bg-white/5 border border-gray-600 rounded-md px-3 py-2 text-sm outline-none focus:border-primary' />
            </div>
            <div className='sm:col-span-2'>
              <label className='text-xs text-gray-400 mb-1 block'>Description</label>
              <textarea name='description' value={form.description} onChange={handleFormChange} rows={2} placeholder='Short description...' className='w-full bg-white/5 border border-gray-600 rounded-md px-3 py-2 text-sm outline-none focus:border-primary resize-none' />
            </div>
            <div className='flex items-center gap-2'>
              <input type='checkbox' id='available' name='available' checked={form.available} onChange={handleFormChange} className='w-4 h-4 accent-primary' />
              <label htmlFor='available' className='text-sm text-gray-300 cursor-pointer'>Available</label>
            </div>
          </div>

          <div className='flex items-center gap-3 pt-2'>
            <button type='submit' disabled={saving} className='flex items-center gap-2 px-6 py-2 bg-primary hover:bg-primary-dull transition rounded-lg text-sm font-medium cursor-pointer disabled:opacity-50'>
              <SaveIcon className='w-4 h-4' />
              {saving ? 'Saving...' : editingId ? 'Update Item' : 'Add Item'}
            </button>
            <button type='button' onClick={cancelForm} className='px-6 py-2 border border-gray-600 hover:border-gray-400 transition rounded-lg text-sm text-gray-400 hover:text-white cursor-pointer'>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className='flex items-center gap-2 mt-6 px-5 py-2.5 bg-primary hover:bg-primary-dull transition rounded-lg text-sm font-medium cursor-pointer active:scale-95'
        >
          <PlusIcon className='w-4 h-4' />
          Add Food Item
        </button>
      )}

      {/* Items Table */}
      <div className='max-w-5xl mt-8 overflow-x-auto'>
        <table className='w-full border-collapse rounded-md overflow-hidden text-nowrap text-sm'>
          <thead>
            <tr className='bg-primary/20 text-left text-white'>
              <th className='p-2 font-medium pl-4'>Name</th>
              <th className='p-2 font-medium'>Category</th>
              <th className='p-2 font-medium'>Price</th>
              <th className='p-2 font-medium'>Stock</th>
              <th className='p-2 font-medium'>Status</th>
              <th className='p-2 font-medium'>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item._id} className='border-b border-primary/10 bg-primary/5 even:bg-primary/10'>
                <td className='p-2 pl-4'>
                  <div className='flex items-center gap-2'>
                    {item.image && (
                      <img src={item.image} alt={item.name} className='w-8 h-8 rounded object-cover flex-shrink-0' />
                    )}
                    <span className='font-medium'>{item.name}</span>
                  </div>
                </td>
                <td className='p-2 text-gray-400'>{item.category}</td>
                <td className='p-2'>{currency}{item.price}</td>
                <td className='p-2'>
                  <span className={item.stock <= 10 ? 'text-amber-400 font-semibold' : ''}>
                    {item.stock}
                  </span>
                </td>
                <td className='p-2'>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${item.available ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {item.available ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className='p-2'>
                  <div className='flex items-center gap-2'>
                    <button
                      onClick={() => handleEdit(item)}
                      className='flex items-center gap-1 px-2.5 py-1 text-xs bg-white/10 hover:bg-white/20 transition rounded cursor-pointer'
                    >
                      <PencilIcon className='w-3 h-3' /> Edit
                    </button>
                    <button
                      onClick={() => handleToggleAvailable(item)}
                      className={`px-2.5 py-1 text-xs rounded cursor-pointer transition ${item.available ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'}`}
                    >
                      {item.available ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className='p-6 text-center text-gray-500'>
                  No food items yet. Click "Add Food Item" to get started.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}

export default ManageFoodItems

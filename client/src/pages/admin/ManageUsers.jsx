import React, { useEffect, useState } from 'react'
import { useAppContext } from '../../context/AppContext'
import Loading from '../../components/Loading'
import { UsersIcon } from 'lucide-react'
import toast from 'react-hot-toast'

const ROLES = ['user', 'organizer']

const ManageUsers = () => {
  const { axios, getToken } = useAppContext()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = await getToken()
        const { data } = await axios.get('/api/admin/users', {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (data.success) setUsers(data.users)
      } catch (error) {
        console.error(error)
      } finally {
        setLoading(false)
      }
    }
    fetchUsers()
  }, [])

  const handleRoleChange = async (userId, role) => {
    setUpdating(userId)
    try {
      const token = await getToken()
      const { data } = await axios.patch(
        `/api/admin/users/${userId}/role`,
        { role },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (data.success) {
        toast.success(data.message)
        setUsers(users.map(u => u._id === userId ? { ...u, role } : u))
      } else {
        toast.error(data.message)
      }
    } catch {
      toast.error('Failed to update role')
    } finally {
      setUpdating(null)
    }
  }

  if (loading) return <Loading />

  return (
    <div className='p-6 max-w-5xl mx-auto'>
      <div className='flex items-center gap-3 mb-6'>
        <UsersIcon className='w-8 h-8 text-primary' />
        <h1 className='text-3xl font-bold'>Manage Users</h1>
      </div>

      <div className='bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden'>
        <table className='w-full text-sm text-left'>
          <thead className='bg-gray-900 border-b border-gray-700 text-gray-400'>
            <tr>
              <th className='p-4 font-medium'>User</th>
              <th className='p-4 font-medium'>Email</th>
              <th className='p-4 font-medium'>Role</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-gray-700'>
            {users.map(user => (
              <tr key={user._id} className='hover:bg-gray-750'>
                <td className='p-4'>
                  <div className='flex items-center gap-3'>
                    <img src={user.image} alt="" className='w-9 h-9 rounded-full object-cover' />
                    <span className='font-medium'>{user.name}</span>
                  </div>
                </td>
                <td className='p-4 text-gray-400'>{user.email}</td>
                <td className='p-4'>
                  <select
                    value={user.role || 'user'}
                    disabled={updating === user._id}
                    onChange={e => handleRoleChange(user._id, e.target.value)}
                    className={`bg-gray-900 border rounded-lg px-3 py-1.5 text-sm outline-none transition cursor-pointer
                      ${user.role === 'organizer' ? 'border-primary text-primary' : 'border-gray-600 text-gray-300'}`}
                  >
                    {ROLES.map(r => (
                      <option key={r} value={r} className='text-white capitalize'>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
                    ))}
                  </select>
                  {updating === user._id && <span className='ml-2 text-xs text-gray-500'>Saving...</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ManageUsers


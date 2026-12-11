import React, { useEffect, useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { StarIcon, Trash2Icon, MessageSquareIcon } from 'lucide-react';
import Loading from '../../components/Loading';

const ManageReviews = () => {
  const { axios, getToken } = useAppContext();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReviews = async () => {
    try {
      const token = await getToken();
      const { data } = await axios.get('/api/admin/reviews', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setReviews(data.reviews);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this review?")) return;
    try {
      const token = await getToken();
      const { data } = await axios.delete(`/api/admin/reviews/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setReviews(reviews.filter(r => r._id !== id));
      } else {
        alert(data.message);
      }
    } catch (error) {
      alert("Error deleting review: " + error.message);
    }
  };

  if (loading) return <Loading />;

  return (
    <div className='p-6'>
      <div className='flex items-center gap-3 mb-6'>
        <MessageSquareIcon className='w-8 h-8 text-primary' />
        <h1 className='text-3xl font-bold'>Manage Reviews</h1>
      </div>

      {error && <p className='text-red-500 mb-4'>{error}</p>}

      <div className='bg-gray-800 rounded-xl overflow-hidden border border-gray-700'>
        <table className='w-full text-left'>
          <thead className='bg-gray-900 border-b border-gray-700 text-gray-400'>
            <tr>
              <th className='p-4 font-medium'>User</th>
              <th className='p-4 font-medium'>Movie</th>
              <th className='p-4 font-medium'>Rating</th>
              <th className='p-4 font-medium'>Review</th>
              <th className='p-4 font-medium'>Date</th>
              <th className='p-4 font-medium text-right'>Actions</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-gray-700'>
            {reviews.map((review) => (
              <tr key={review._id} className='hover:bg-gray-750'>
                <td className='p-4'>
                  <p className='font-medium'>{review.user?.name || 'Unknown'}</p>
                  <p className='text-xs text-gray-500'>{review.user?.email}</p>
                </td>
                <td className='p-4 font-medium text-primary'>{review.movie?.title}</td>
                <td className='p-4'>
                  <div className='flex items-center gap-1 text-yellow-400'>
                    <span>{review.rating}</span>
                    <StarIcon className='w-4 h-4 fill-current' />
                  </div>
                </td>
                <td className='p-4 max-w-xs truncate text-sm text-gray-300' title={review.reviewText}>
                  {review.reviewText || <span className='text-gray-600 italic'>No text</span>}
                </td>
                <td className='p-4 text-sm text-gray-400'>
                  {new Date(review.createdAt).toLocaleDateString()}
                </td>
                <td className='p-4 text-right'>
                  <button 
                    onClick={() => handleDelete(review._id)}
                    className='p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition'
                    title='Delete Review'
                  >
                    <Trash2Icon className='w-5 h-5' />
                  </button>
                </td>
              </tr>
            ))}
            {reviews.length === 0 && (
              <tr>
                <td colSpan="6" className='p-8 text-center text-gray-500'>
                  No reviews found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManageReviews;

import React, { useEffect, useState } from 'react'
import { Trash2Icon } from 'lucide-react';
import toast from 'react-hot-toast';
import Loading from '../../components/Loading';
import Title from '../../components/admin/Title';
import { dateFormat } from '../../lib/dateFormat';
import { useAppContext } from '../../context/AppContext';

const ListShows = () => {

    const currency = import.meta.env.VITE_CURRENCY

    const {axios, getToken, user, fetchShows} = useAppContext()

    const [shows, setShows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState(null);

    const handleDeleteShow = async (show) => {
        const movieTitle = show.movie?.title || 'this movie';
        if (!window.confirm(`Remove show for "${movieTitle}" on ${dateFormat(show.showDateTime)}?`)) {
            return;
        }

        setDeletingId(show._id);
        try {
            const token = await getToken();
            const { data } = await axios.delete(`/api/admin/shows/${show._id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (data.success) {
                setShows((prev) => prev.filter((item) => item._id !== show._id));
                toast.success(data.message);
                fetchShows();
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            console.error(error);
            toast.error('Failed to remove show');
        } finally {
            setDeletingId(null);
        }
    };

    useEffect(() => {
        const getAllShows = async () =>{
            try {
                const token = await getToken()

                if(!token){
                    setLoading(false);
                    return;
                }

                const { data } = await axios.get("/api/admin/all-shows", {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if(data.success){
                    setShows(data.shows)
                }
            } catch (error) {
                console.error(error);
            }
            setLoading(false);
        }

        if(user){
            getAllShows();
        }   
    }, [axios, getToken, user]);

  return !loading ? (
    <>
      <Title text1="List" text2="Shows" />
      <div className="max-w-4xl mt-6 overflow-x-auto">
         <table className="w-full border-collapse rounded-md overflow-hidden text-nowrap">
             <thead>
                <tr className="bg-primary/20 text-left text-white">
                    <th className="p-2 font-medium pl-5">Movie Name</th>
                    <th className="p-2 font-medium">Show Time</th>
                    <th className="p-2 font-medium">Total Bookings</th>
                    <th className="p-2 font-medium">Earnings</th>
                    <th className="p-2 font-medium text-right pr-5">Action</th>
                </tr>
            </thead>
            <tbody className="text-sm font-light">
                {shows.filter((show) => show.movie).map((show) => (
                    <tr key={show._id} className="border-b border-primary/10 bg-primary/5 even:bg-primary/10">
                        <td className="p-2 min-w-45 pl-5">{show.movie.title}</td>
                        <td className="p-2">{dateFormat(show.showDateTime)}</td>
                        <td className="p-2">{Object.keys(show.occupiedSeats).length}</td>
                        <td className="p-2">{currency} {Object.keys(show.occupiedSeats).length * show.showPrice}</td>
                        <td className="p-2 text-right pr-5">
                            <button
                                onClick={() => handleDeleteShow(show)}
                                disabled={deletingId === show._id}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-red-400 hover:bg-red-500/20 disabled:opacity-50 transition cursor-pointer"
                                title="Remove Show"
                            >
                                <Trash2Icon className="w-4 h-4" />
                                <span>{deletingId === show._id ? 'Removing...' : 'Remove'}</span>
                            </button>
                        </td>
                    </tr>
                ))}
                {shows.filter((show) => show.movie).length === 0 && (
                    <tr>
                        <td colSpan={5} className="p-6 text-center text-gray-400">
                            No active shows found.
                        </td>
                    </tr>
                )}
            </tbody>

         </table>
      </div>
    </>
  ) : <Loading />
}

export default ListShows

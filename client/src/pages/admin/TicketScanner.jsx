import React, { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { ScanIcon, CheckCircleIcon, XCircleIcon, AlertCircleIcon, TicketIcon } from 'lucide-react';
import { dateFormat } from '../../lib/dateFormat';

const TicketScanner = () => {
  const { axios, getToken } = useAppContext();
  const [ticketCode, setTicketCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleValidate = async (e) => {
    e.preventDefault();
    if (!ticketCode.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const token = await getToken();
      const { data } = await axios.post('/api/admin/tickets/validate', 
        { ticketCode: ticketCode.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.success) {
        setResult(data.booking);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUseTicket = async () => {
    setLoading(true);
    setError('');

    try {
      const token = await getToken();
      const { data } = await axios.post('/api/admin/tickets/use', 
        { ticketCode: result.ticketCode || ticketCode.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.success) {
        // Update local state to reflect used status
        setResult({
          ...result,
          ticketStatus: 'used',
          entryTime: new Date().toISOString()
        });
      } else {
        setError(data.message);
        if (data.entryTime) {
          setResult({
            ...result,
            ticketStatus: 'used',
            entryTime: data.entryTime
          });
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='p-6 min-h-screen bg-gray-900'>
      <div className='max-w-xl mx-auto'>
        <div className='flex items-center gap-3 mb-8'>
          <ScanIcon className='w-8 h-8 text-primary' />
          <h1 className='text-3xl font-bold'>Ticket Scanner</h1>
        </div>

        <div className='bg-gray-800 p-6 rounded-2xl shadow-lg border border-gray-700'>
          <form onSubmit={handleValidate} className='flex flex-col gap-4'>
            <div>
              <label className='block text-sm font-medium text-gray-400 mb-2'>Enter Ticket Code</label>
              <input 
                type="text" 
                value={ticketCode}
                onChange={(e) => setTicketCode(e.target.value.toUpperCase())}
                placeholder="e.g. MB-2026-X9K3"
                className='w-full p-4 text-2xl font-mono text-center tracking-widest bg-gray-900 border border-gray-600 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none transition'
                required
              />
            </div>
            <button 
              type="submit" 
              disabled={loading || !ticketCode}
              className='w-full py-4 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 disabled:opacity-50 transition'
            >
              {loading ? 'Processing...' : 'Validate Ticket'}
            </button>
          </form>

          {error && (
            <div className='mt-6 p-4 bg-red-500/10 border border-red-500/50 rounded-xl flex items-start gap-3'>
              <AlertCircleIcon className='w-6 h-6 text-red-500 shrink-0' />
              <div>
                <p className='text-red-500 font-medium'>Error</p>
                <p className='text-sm text-red-400'>{error}</p>
                {result?.entryTime && (
                  <p className='text-xs text-red-400 mt-1'>
                    Entry recorded at: {new Date(result.entryTime).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          )}

          {result && !error && (
            <div className='mt-8 pt-6 border-t border-gray-700 animate-in fade-in'>
              <div className='flex items-center justify-between mb-4'>
                <h2 className='text-xl font-semibold flex items-center gap-2'>
                  <TicketIcon className="w-5 h-5 text-gray-400" /> Ticket Details
                </h2>
                {result.ticketStatus === 'active' ? (
                  <span className='flex items-center gap-1 text-green-400 bg-green-400/10 px-3 py-1 rounded-full text-sm font-medium'>
                    <CheckCircleIcon className="w-4 h-4" /> ACTIVE
                  </span>
                ) : (
                  <span className='flex items-center gap-1 text-gray-400 bg-gray-400/10 px-3 py-1 rounded-full text-sm font-medium'>
                    <XCircleIcon className="w-4 h-4" /> USED
                  </span>
                )}
              </div>

              <div className='space-y-4 bg-gray-900 p-4 rounded-xl mb-6'>
                <div>
                  <p className='text-xs text-gray-500 uppercase font-semibold'>Movie</p>
                  <p className='text-lg font-medium text-white'>{result.movieTitle}</p>
                </div>
                <div className='grid grid-cols-2 gap-4'>
                  <div>
                    <p className='text-xs text-gray-500 uppercase font-semibold'>Date & Time</p>
                    <p className='text-sm text-gray-300'>{dateFormat(result.showDateTime)}<br/>{new Date(result.showDateTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                  </div>
                  <div>
                    <p className='text-xs text-gray-500 uppercase font-semibold'>Seats</p>
                    <p className='text-sm text-primary font-medium tracking-wide'>{result.seats.join(', ')}</p>
                  </div>
                </div>
                <div>
                  <p className='text-xs text-gray-500 uppercase font-semibold'>Customer Name</p>
                  <p className='text-sm text-gray-300'>{result.customerName}</p>
                </div>
              </div>

              {result.ticketStatus === 'active' && (
                <button 
                  onClick={handleUseTicket}
                  disabled={loading}
                  className='w-full py-4 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-green-900/20'
                >
                  <CheckCircleIcon className="w-5 h-5" /> Verify Entry & Mark Used
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TicketScanner;

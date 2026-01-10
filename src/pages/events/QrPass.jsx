import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import QRCode from 'react-qr-code';
import { format } from 'date-fns';
import { Ticket, Calendar, MapPin, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const QrPass = () => {
    const { user } = useAuth();
    const [registrations, setRegistrations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedTicket, setSelectedTicket] = useState(null);

    useEffect(() => {
        fetchRegistrations();
    }, [user]);

    const fetchRegistrations = async () => {
        try {
            // Fetch registrations with event and club details
            const { data, error } = await supabase
                .from('event_registrations')
                .select(`
          *,
          events (
            id,
            title,
            date,
            location,
            image_url,
            created_by,
            clubs ( name )
          )
        `)
                .eq('user_id', user.id)
                .order('registered_at', { ascending: false });

            if (error) throw error;
            setRegistrations(data);
            if (data.length > 0) setSelectedTicket(data[0]);
        } catch (error) {
            console.error('Error fetching tickets:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCancelTicket = async (ticketId) => {
        if (!window.confirm("Are you sure you want to cancel this ticket? This action cannot be undone.")) return;

        try {
            const { error } = await supabase
                .from('event_registrations')
                .delete()
                .eq('id', ticketId)
                .eq('user_id', user.id); // Security check

            if (error) throw error;

            // Update local state
            const updated = registrations.filter(r => r.id !== ticketId);
            setRegistrations(updated);

            if (updated.length > 0) {
                setSelectedTicket(updated[0]);
            } else {
                setSelectedTicket(null);
            }

            alert('Ticket cancelled successfully.');
        } catch (error) {
            console.error('Error cancelling ticket:', error);
            alert('Failed to cancel ticket.');
        }
    };

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;

    return (
        <div className="h-[calc(100vh-8rem)] flex flex-col">
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-800">My Tickets</h1>
                <p className="text-gray-500">Access your digital passes for upcoming events</p>
            </div>

            {registrations.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-white rounded-2xl border border-dashed border-gray-200">
                    <Ticket className="w-16 h-16 text-gray-300 mb-4" />
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">No Tickets Yet</h3>
                    <p className="text-gray-500 mb-6">You haven't registered for any events yet.</p>
                    <Link to="/clubs" className="px-6 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
                        Explore Events
                    </Link>
                </div>
            ) : (
                <div className="flex flex-col lg:flex-row gap-8 h-full min-h-0">
                    {/* Ticket List */}
                    <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                        {registrations.map(reg => (
                            <div
                                key={reg.id}
                                onClick={() => setSelectedTicket(reg)}
                                className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center gap-4 ${selectedTicket?.id === reg.id
                                    ? 'bg-indigo-50 border-indigo-600 ring-1 ring-indigo-600'
                                    : 'bg-white border-gray-200 hover:border-indigo-300'
                                    }`}
                            >
                                <div className="w-16 h-16 rounded-lg bg-gray-200 overflow-hidden flex-shrink-0">
                                    <img src={reg.events?.image_url} alt="" className="w-full h-full object-cover" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-gray-900 truncate">{reg.events?.title}</h4>
                                    <p className="text-xs text-gray-500 mb-1">{reg.events?.clubs?.name}</p>
                                    <p className="text-xs text-indigo-600 font-medium flex items-center">
                                        <Calendar className="w-3 h-3 mr-1" />
                                        {format(new Date(reg.events?.date), 'MMM d, h:mm a')}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Ticket Preview (Detail + QR) */}
                    <div className="lg:w-96 flex-shrink-0">
                        {selectedTicket && (
                            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100 flex flex-col">
                                <div className="bg-indigo-600 p-6 text-white text-center relative overflow-hidden">
                                    <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent"></div>
                                    <h3 className="text-xl font-bold relative z-10">{selectedTicket.events?.clubs?.name}</h3>
                                    <span className="text-indigo-200 text-xs font-medium relative z-10 tracking-widest uppercase">Presents</span>
                                </div>

                                <div className="p-6 text-center border-b-2 border-dashed border-gray-100 relative">
                                    {/* Semicolons for ticket cutout effect */}
                                    <div className="absolute -left-3 bottom-[-13px] w-6 h-6 bg-gray-50 rounded-full"></div>
                                    <div className="absolute -right-3 bottom-[-13px] w-6 h-6 bg-gray-50 rounded-full"></div>

                                    <h2 className="text-2xl font-bold text-gray-900 mb-2 leading-tight">{selectedTicket.events?.title}</h2>

                                    <div className="flex flex-col items-center gap-2 mt-4 text-sm text-gray-600">
                                        <div className="flex items-center">
                                            <Calendar className="w-4 h-4 mr-2 text-indigo-500" />
                                            {format(new Date(selectedTicket.events?.date), 'PPP')}
                                        </div>
                                        <div className="flex items-center">
                                            <MapPin className="w-4 h-4 mr-2 text-indigo-500" />
                                            {selectedTicket.events?.location}
                                        </div>
                                    </div>
                                </div>

                                <div className="p-8 pb-10 bg-white flex flex-col items-center justify-center">
                                    <div className="bg-white p-2 rounded-xl shadow-lg border border-gray-100 mb-4">
                                        <QRCode value={selectedTicket.qr_code_data || 'INVALID_TICKET'} size={180} />
                                    </div>
                                    <p className="text-xs text-center text-gray-400 font-mono tracking-wider">
                                        ID: {selectedTicket.id.split('-')[0].toUpperCase()}
                                    </p>
                                    <p className="text-xs text-gray-400 mt-2 mb-6">Scan at entrance</p>

                                    {(new Date(selectedTicket.events?.date) < new Date()) ? (
                                        <div className="w-full py-2 px-4 bg-gray-300 text-gray-600 text-sm font-bold rounded-xl text-center cursor-not-allowed">
                                            Event Ended
                                        </div>
                                    ) : (
                                        selectedTicket.events?.created_by !== user.id && (
                                            <button
                                                onClick={() => handleCancelTicket(selectedTicket.id)}
                                                className="w-full py-2 px-4 bg-red-50 text-red-600 text-sm font-semibold rounded-xl hover:bg-red-100 transition-colors border border-red-200"
                                            >
                                                Cancel Ticket
                                            </button>
                                        )
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default QrPass;

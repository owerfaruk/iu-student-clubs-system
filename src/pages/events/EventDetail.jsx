import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { Calendar, MapPin, Users, Share2, AlertCircle, CheckCircle2, Loader2, Ticket, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

const EventDetail = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [registering, setRegistering] = useState(false);
    const [isRegistered, setIsRegistered] = useState(false);
    const [registrationCount, setRegistrationCount] = useState(0);
    const [showAttendeesModal, setShowAttendeesModal] = useState(false);
    const [attendees, setAttendees] = useState([]);
    const [loadingAttendees, setLoadingAttendees] = useState(false);

    useEffect(() => {
        fetchEventDetails();
        if (user) checkRegistration();
    }, [id, user]);

    const fetchEventDetails = async () => {
        try {
            // Fetch event info and related club info
            const { data: eventData, error } = await supabase
                .from('events')
                .select(`
          *,
          clubs (
            id,
            name,
            image_url,
            president_id
          )
        `)
                .eq('id', id)
                .single();

            if (error) throw error;
            setEvent(eventData);

            // Fetch current registration count
            const { count, error: countError } = await supabase
                .from('event_registrations')
                .select('*', { count: 'exact', head: true })
                .eq('event_id', id);

            if (countError) throw countError;
            setRegistrationCount(count || 0);

        } catch (error) {
            console.error('Error fetching event:', error);
        } finally {
            setLoading(false);
        }
    };

    const checkRegistration = async () => {
        const { data } = await supabase
            .from('event_registrations')
            .select('id')
            .eq('event_id', id)
            .eq('user_id', user.id)
            .single();

        setIsRegistered(!!data);
    };

    const handleDeleteEvent = async () => {
        if (!window.confirm('Are you sure you want to cancel this event? This action cannot be undone and all attendees will be notified.')) {
            return;
        }

        try {
            setLoading(true);

            // 1. Fetch all registered users to notify
            const { data: registrations } = await supabase
                .from('event_registrations')
                .select('user_id')
                .eq('event_id', id);

            // 2. Delete the event
            const { error: deleteError } = await supabase
                .from('events')
                .delete()
                .eq('id', id);

            if (deleteError) throw deleteError;

            // 3. Notify all registered users
            if (registrations && registrations.length > 0) {
                const notifications = registrations.map(reg => ({
                    user_id: reg.user_id,
                    message: `Important: The event "${event.title}" has been cancelled.`,
                    is_read: false,
                    created_at: new Date().toISOString()
                }));

                await supabase.from('notifications').insert(notifications);
            }

            alert('Event cancelled successfully. Attendees have been notified.');
            navigate(`/clubs/${event.clubs.id}`);
        } catch (error) {
            console.error('Error cancelling event:', error);
            alert('Failed to cancel event.');
        } finally {
            setLoading(false);
        }
    };

    const handleRegister = async () => {
        if (event.capacity > 0 && registrationCount >= event.capacity) {
            alert('Sorry, this event is fully booked.');
            return;
        }

        setRegistering(true);
        try {
            // Mock QR data - in a real app this might be signed or a specific token
            const qrData = JSON.stringify({
                eventId: id,
                userId: user.id,
                timestamp: new Date().toISOString()
            });

            const { error } = await supabase
                .from('event_registrations')
                .insert({
                    event_id: id,
                    user_id: user.id,
                    qr_code_data: qrData
                });

            if (error) throw error;

            setIsRegistered(true);
            setRegistrationCount(prev => prev + 1);
            alert('Successfully registered!');
            navigate('/tickets'); // Redirect to tickets page to see the pass
        } catch (error) {
            console.error('Error registering:', error);
            alert('Failed to register for the event.');
        } finally {
            setRegistering(false);
        }
    };

    const fetchAttendees = async () => {
        if (!user) return;
        setLoadingAttendees(true);
        try {
            const { data, error } = await supabase
                .from('event_registrations')
                .select(`
                    id,
                    user:profiles (
                        id,
                        full_name,
                        avatar_url,
                        email
                    )
                `)
                .eq('event_id', id);

            if (error) throw error;
            setAttendees(data || []);
        } catch (error) {
            console.error('Error fetching attendees:', error);
        } finally {
            setLoadingAttendees(false);
        }
    };

    const handleRemoveAttendee = async (registrationId, attendeeName) => {
        if (!confirm(`Are you sure you want to remove ${attendeeName} from this event?`)) return;

        // Optimistic Update: Remove locally first
        const previousAttendees = [...attendees];
        const previousCount = registrationCount;

        setAttendees(prev => prev.filter(a => a.id !== registrationId));
        setRegistrationCount(prev => prev - 1);

        try {
            const { error } = await supabase
                .from('event_registrations')
                .delete()
                .eq('id', registrationId);

            if (error) throw error;

            alert(`${attendeeName} has been removed.`);
        } catch (error) {
            console.error('Error removing attendee:', error);
            alert(`Failed to remove user: ${error.message}`);

            // Revert state on error
            setAttendees(previousAttendees);
            setRegistrationCount(previousCount);
        }
    };

    const isAdmin = user && event?.clubs?.president_id === user.id;

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;
    if (!event) return <div className="text-center p-12">Event not found.</div>;

    const isFull = event.capacity > 0 && registrationCount >= event.capacity;
    const remainingSpots = event.capacity > 0 ? event.capacity - registrationCount : null;
    const isEventEnded = new Date(event.date) < new Date();

    return (
        <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
                {/* Banner */}
                <div className="relative h-64 sm:h-80">
                    <img
                        src={event.image_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80'}
                        alt={event.title}
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-4 py-1.5 rounded-full font-bold text-indigo-600 shadow-sm flex items-center">
                        <Ticket className="w-4 h-4 mr-2" />
                        {event.capacity === 0 ? 'Unlimited' : (
                            isFull ? 'Sold Out' : `${remainingSpots} spots left`
                        )}
                    </div>
                </div>

                <div className="p-8">
                    <div className="flex flex-col md:flex-row gap-8">
                        {/* Main Content */}
                        <div className="flex-1">
                            <div className="flex items-center space-x-2 text-indigo-600 font-semibold mb-3">
                                <span className="uppercase tracking-wide text-xs">Event by {event.clubs?.name}</span>
                            </div>

                            <h1 className="text-3xl font-bold text-gray-900 mb-4">{event.title}</h1>

                            <div className="flex items-center gap-6 mb-8 text-gray-600">
                                <div className="flex items-center">
                                    <Calendar className="w-5 h-5 mr-2 text-indigo-500" />
                                    <span>{format(new Date(event.date), 'PPP p')}</span>
                                </div>
                                <div className="flex items-center">
                                    <MapPin className="w-5 h-5 mr-2 text-indigo-500" />
                                    <span>{event.location}</span>
                                </div>
                            </div>

                            <div className="prose prose-indigo text-gray-600 max-w-none mb-8">
                                <h3 className="text-lg font-bold text-gray-800 mb-2">About Event</h3>
                                <p>{event.description || 'No description provided.'}</p>
                            </div>

                            {/* Action Area */}
                            <div className="flex items-center gap-4 border-t border-gray-100 pt-6">
                                {isEventEnded ? (
                                    <div className="w-full bg-gray-300 text-gray-600 py-3 rounded-xl font-bold text-center cursor-not-allowed">
                                        Event Ended
                                    </div>
                                ) : (
                                    <>
                                        {!isRegistered ? (
                                            <button
                                                onClick={handleRegister}
                                                disabled={registering || isFull}
                                                className={`flex-1 py-3 px-6 rounded-xl font-bold text-white shadow-lg transition-all transform active:scale-95 ${isFull
                                                    ? 'bg-gray-400 cursor-not-allowed'
                                                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                                                    }`}
                                            >
                                                {registering ? 'Registering...' : (isFull ? 'Sold Out' : 'Register Now / Get Ticket')}
                                            </button>
                                        ) : (
                                            <div className="flex-1 flex flex-col gap-3">
                                                <div className="bg-green-50 text-green-700 border border-green-200 p-4 rounded-xl flex items-center justify-center font-medium">
                                                    <CheckCircle2 className="w-5 h-5 mr-2" />
                                                    You are registered for this event!
                                                </div>
                                                <button
                                                    onClick={() => navigate('/tickets')}
                                                    className="w-full py-2.5 text-indigo-600 hover:bg-indigo-50 rounded-lg font-semibold transition-colors"
                                                >
                                                    View My Ticket
                                                </button>
                                            </div>
                                        )}

                                        {user && event.clubs?.president_id === user.id && (
                                            <button
                                                onClick={handleDeleteEvent}
                                                className="p-3 bg-red-50 text-red-600 rounded-xl font-semibold border border-red-200 hover:bg-red-100 transition-colors"
                                                title="Cancel Event"
                                            >
                                                Cancel Event
                                            </button>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Sidebar / Speaker info placeholder */}
                        <div className="w-full md:w-72 space-y-6">
                            <div
                                onClick={() => {
                                    setShowAttendeesModal(true);
                                    fetchAttendees();
                                }}
                                className="bg-gray-50 p-6 rounded-2xl border border-gray-100 cursor-pointer hover:bg-gray-100 transition-colors group"
                            >
                                <h4 className="font-bold text-gray-800 mb-4 flex items-center group-hover:text-indigo-600">
                                    <Users className="w-5 h-5 mr-2 text-gray-400 group-hover:text-indigo-500" />
                                    Attendees
                                </h4>
                                <div className="flex items-center mb-2">
                                    <div className="flex -space-x-3">
                                        {[1, 2, 3].map(i => (
                                            <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-gray-300 flex items-center justify-center text-xs font-bold text-gray-500">
                                                ?
                                            </div>
                                        ))}
                                    </div>
                                    <span className="ml-4 text-sm text-gray-500 font-medium">
                                        View all {registrationCount} registered
                                    </span>
                                </div>
                            </div>

                            {/* Map Placeholder */}
                            <div className="h-48 rounded-2xl border border-indigo-100 overflow-hidden mt-6">
                                <img
                                    src="https://r.resimlink.com/RpJ23f.png"
                                    alt="Event Location"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Attendees Modal */}
            {showAttendeesModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="text-xl font-bold text-gray-900">Attendees ({registrationCount})</h3>
                            <button
                                onClick={() => setShowAttendeesModal(false)}
                                className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-200 rounded-full transition-colors"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="overflow-y-auto p-6 flex-1">
                            {loadingAttendees ? (
                                <div className="flex justify-center py-8">
                                    <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                                </div>
                            ) : attendees.length > 0 ? (
                                <div className="space-y-4">
                                    {attendees.map(item => (
                                        <div key={item.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-all">
                                            <div className="flex items-center space-x-3">
                                                <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden shrink-0">
                                                    {item.user.avatar_url ? (
                                                        <img src={item.user.avatar_url} alt={item.user.full_name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                                                            {item.user.full_name?.charAt(0)}
                                                        </div>
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-gray-900">{item.user.full_name}</div>
                                                    <div className="text-xs text-gray-500">{item.user.email}</div>
                                                </div>
                                            </div>

                                            {isAdmin && item.user.id !== user.id && (
                                                <button
                                                    onClick={() => handleRemoveAttendee(item.id, item.user.full_name)}
                                                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                                                    title="Remove User"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-gray-500">
                                    No attendees found.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}



        </div>
    );
};

export default EventDetail;

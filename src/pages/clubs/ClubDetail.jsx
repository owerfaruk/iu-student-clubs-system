import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { MapPin, Calendar, Users, MessageSquare, ShieldCheck, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

const ClubDetail = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [club, setClub] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isMember, setIsMember] = useState(false);
    const [activeTab, setActiveTab] = useState('about');
    const [joining, setJoining] = useState(false);
    const [leaving, setLeaving] = useState(false);

    const [events, setEvents] = useState([]);

    useEffect(() => {
        fetchClubDetails();
        fetchEvents();
        if (user) checkMembership();
    }, [id, user]);

    const fetchEvents = async () => {
        const { data } = await supabase
            .from('events')
            .select('*')
            .eq('club_id', id)
            .gte('date', new Date().toISOString())
            .order('date', { ascending: true });

        if (data) {
            setEvents(data);
        } else {
            setEvents([]);
        }
    };

    const fetchClubDetails = async () => {
        try {
            const { data, error } = await supabase
                .from('clubs')
                .select(`
          *,
          president:profiles!president_id(full_name, email, avatar_url)
        `)
                .eq('id', id)
                .single();

            if (error) throw error;
            setClub(data);
        } catch (error) {
            console.error('Error fetching club details:', error);
        } finally {
            setLoading(false);
        }
    };

    const checkMembership = async () => {
        const { data } = await supabase
            .from('club_members')
            .select('id')
            .eq('club_id', id)
            .eq('user_id', user.id)
            .single();

        setIsMember(!!data);
    };

    const handleJoinClub = async () => {
        setJoining(true);
        try {
            const { error } = await supabase
                .from('club_members')
                .insert({
                    club_id: id,
                    user_id: user.id
                });

            if (error) throw error;
            setIsMember(true);
            alert('Successfully joined the club!');
        } catch (error) {
            console.error('Error joining club:', error);
            alert('Failed to join club.');
        } finally {
            setJoining(false);
        }
    };

    const handleLeaveClub = async () => {
        if (!confirm('Are you sure you want to leave this club?')) return;

        setLeaving(true);
        try {
            const { error } = await supabase
                .from('club_members')
                .delete()
                .eq('club_id', id)
                .eq('user_id', user.id);

            if (error) throw error;
            setIsMember(false);
            alert('You have left the club.');
        } catch (error) {
            console.error('Error leaving club:', error);
            alert('Failed to leave club.');
        } finally {
            setLeaving(false);
        }
    };

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;
    if (!club) return <div className="text-center p-12">Club not found.</div>;

    return (
        <div>
            {/* Hero Header */}
            <div className="relative h-64 md:h-80 rounded-2xl overflow-hidden mb-8 group">
                <img
                    src={club.image_url || 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80'}
                    alt={club.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-end p-8">
                    <div className="w-full flex flex-col md:flex-row justify-between items-end gap-6">
                        <div>
                            <span className="inline-block px-3 py-1 bg-indigo-600 text-white text-xs font-semibold rounded-full mb-3 shadow-lg">{club.category}</span>
                            <h1 className="text-4xl font-bold text-white mb-2 text-shadow-sm">{club.name}</h1>
                            <div className="flex items-center text-gray-200 gap-4 text-sm font-medium">
                                <span className="flex items-center"><ShieldCheck className="w-4 h-4 mr-1.5" /> President: {club.president?.full_name}</span>
                                {/* <span className="flex items-center"><Users className="w-4 h-4 mr-1.5" /> 124 Members</span> */}
                            </div>
                        </div>

                        {!isMember ? (
                            <button
                                onClick={handleJoinClub}
                                disabled={joining}
                                className="bg-white text-gray-900 px-8 py-3 rounded-xl font-bold hover:bg-indigo-50 transition-colors shadow-lg active:scale-95 disabled:opacity-75"
                            >
                                {joining ? 'Joining...' : 'Join Club'}
                            </button>
                        ) : (
                            user.id === club.president_id ? (
                                <div className="bg-indigo-600/90 backdrop-blur-md border border-indigo-400 text-white px-8 py-3 rounded-xl font-bold shadow-lg flex items-center cursor-default">
                                    <ShieldCheck className="w-5 h-5 mr-2" />
                                    President
                                </div>
                            ) : (
                                <button
                                    onClick={handleLeaveClub}
                                    disabled={leaving}
                                    className="bg-white/90 backdrop-blur-md border border-white/50 text-red-600 px-8 py-3 rounded-xl font-bold hover:bg-red-50 transition-colors shadow-lg active:scale-95 disabled:opacity-75 flex items-center"
                                >
                                    {leaving ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Leaving...
                                        </>
                                    ) : (
                                        <>
                                            Leave Club
                                        </>
                                    )}
                                </button>
                            )
                        )}
                    </div>
                </div>
            </div>

            {/* Tabs Navigation */}
            <div className="flex border-b border-gray-200 mb-8 overflow-x-auto">
                {['about', 'events'].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-6 py-4 font-medium text-sm transition-colors relative whitespace-nowrap ${activeTab === tab
                            ? 'text-indigo-600'
                            : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                        {activeTab === tab && (
                            <span className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600 rounded-t-full"></span>
                        )}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="min-h-[300px]">
                {activeTab === 'about' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="md:col-span-2 space-y-6">
                            <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">About the Club</h3>
                                <p className="text-gray-600 leading-relaxed">{club.description || 'No description available.'}</p>
                            </section>
                        </div>

                        <div className="space-y-6">
                            <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">Club Board</h3>
                                <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden">
                                        {/* Avatar placeholder */}
                                        <div className="w-full h-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                                            {club.president?.full_name?.charAt(0)}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="font-semibold text-gray-900">{club.president?.full_name}</div>
                                        <div className="text-xs text-indigo-600 font-medium">President</div>
                                    </div>
                                </div>
                            </section>
                        </div>
                    </div>
                )}

                {activeTab === 'events' && (
                    <div className="space-y-4">
                        {events.length > 0 ? (
                            events.map(event => (
                                <div
                                    key={event.id}
                                    onClick={() => navigate(`/events/${event.id}`)}
                                    className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-6 hover:shadow-md transition-all cursor-pointer hover:bg-gray-50 group"
                                >
                                    <div className="w-full md:w-48 h-32 rounded-xl bg-gray-100 overflow-hidden shrink-0">
                                        <img
                                            src={event.image_url || 'https://via.placeholder.com/300'}
                                            alt={event.title}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center text-sm text-indigo-600 font-semibold mb-2">
                                            <Calendar className="w-4 h-4 mr-2" />
                                            {format(new Date(event.date), 'MMMM d, yyyy • h:mm a')}
                                        </div>
                                        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">{event.title}</h3>
                                        <div className="flex items-center text-gray-500 text-sm mb-4">
                                            <MapPin className="w-4 h-4 mr-1.5" />
                                            {event.location}
                                        </div>
                                        <p className="text-gray-600 line-clamp-2">{event.description}</p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200">
                                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                <p className="text-gray-500">No upcoming events scheduled.</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ClubDetail;

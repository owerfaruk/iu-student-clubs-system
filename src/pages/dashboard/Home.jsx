import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import { Calendar, ArrowRight, Star, TrendingUp, Users, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

const Home = () => {
    const { user, profile } = useAuth();
    const [announcements, setAnnouncements] = useState([]);
    const [popularEvents, setPopularEvents] = useState([]);
    const [recommendedClubs, setRecommendedClubs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) loadDashboardData();
    }, [user]);

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            // 1. Fetch joined club IDs
            const { data: joined } = await supabase
                .from('club_members')
                .select('club_id')
                .eq('user_id', user.id);

            const joinedClubIds = joined?.map(j => j.club_id) || [];

            // 2. Announcements Feed (Events from joined clubs)
            // If no clubs joined, show latest global events
            let announcementsQuery = supabase
                .from('events')
                .select(`
          *,
          clubs (id, name, image_url)
        `)
                .order('created_at', { ascending: false })
                .limit(5);

            if (joinedClubIds.length > 0) {
                announcementsQuery = announcementsQuery.in('club_id', joinedClubIds);
            }

            const { data: annData } = await announcementsQuery;
            setAnnouncements(annData || []);

            // 3. Popular Events (Highest capacity for now as proxy for popularity)
            const { data: popData } = await supabase
                .from('events')
                .select(`
          *,
          clubs (name)
        `)
                .order('capacity', { ascending: false }) // Proxy for "popular"
                .limit(3);
            setPopularEvents(popData || []);

            // 4. Recommended Clubs (Clubs NOT joined)
            let recQuery = supabase
                .from('clubs')
                .select('*');

            if (joinedClubIds.length > 0) {
                recQuery = recQuery.not('id', 'in', `(${joinedClubIds.join(',')})`);
            }

            const { data: recData } = await recQuery.limit(3);
            setRecommendedClubs(recData || []);

        } catch (error) {
            console.error('Error loading dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;

    return (
        <div className="space-y-8">
            {/* Welcome Section */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
                <div className="relative z-10">
                    <h1 className="text-3xl font-bold mb-2">Welcome back, {profile?.full_name?.split(' ')[0]}! 👋</h1>
                    <p className="text-indigo-100 max-w-xl">
                        Check out what's happening in your clubs and discover new communities at Istanbul University.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Feed */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-gray-800 flex items-center">
                            <TrendingUp className="w-5 h-5 mr-2 text-indigo-600" />
                            Current Events
                        </h2>
                        <Link to="/events" className="text-sm font-semibold text-indigo-600 hover:underline">View Calendar</Link>
                    </div>

                    <div className="space-y-4">
                        {announcements.length > 0 ? (
                            announcements.map(event => (
                                <div key={event.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex gap-4">
                                    <div className="flex-shrink-0">
                                        <img
                                            src={event.image_url || event.clubs?.image_url || 'https://via.placeholder.com/50'}
                                            alt=""
                                            className="w-12 h-12 rounded-xl object-cover bg-gray-100"
                                        />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="font-bold text-gray-900 truncate">{event.title}</h3>
                                                <p className="text-sm text-gray-500 mb-1">by <span className="font-medium text-gray-700">{event.clubs?.name}</span></p>
                                            </div>
                                            <span className="text-xs font-semibold bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-full whitespace-nowrap">
                                                New Event
                                            </span>
                                        </div>
                                        <p className="text-gray-600 text-sm line-clamp-2 mt-1">{event.description}</p>
                                        <div className="flex items-center gap-4 mt-3 text-xs text-gray-400">
                                            <span className="flex items-center"><Calendar className="w-3 h-3 mr-1" /> {format(new Date(event.date), 'MMM d, h:mm a')}</span>
                                            <Link to={`/events/${event.id}`} className="text-indigo-600 font-medium hover:underline ml-auto">
                                                View Details →
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200">
                                <p className="text-gray-500">No updates yet. Join some clubs to see their events here!</p>
                                <Link to="/clubs" className="inline-block mt-3 text-indigo-600 font-semibold hover:underline">Explore Clubs</Link>
                            </div>
                        )}
                    </div>
                </div>

                {/* Sidebar Widgets */}
                <div className="space-y-8">
                    {/* Popular Events */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                        <h3 className="font-bold text-gray-800 mb-4 flex items-center">
                            <Star className="w-4 h-4 mr-2 text-yellow-500" />
                            Popular Events
                        </h3>
                        <div className="space-y-4">
                            {popularEvents.map(event => (
                                <Link to={`/events/${event.id}`} key={event.id} className="group block">
                                    <div className="flex gap-3">
                                        <div className="w-16 h-16 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                                            <img src={event.image_url} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-bold text-gray-900 text-sm truncate group-hover:text-indigo-600 transition-colors">{event.title}</h4>
                                            <p className="text-xs text-gray-500 truncate">{event.clubs?.name}</p>
                                            <p className="text-xs text-indigo-600 font-medium mt-1">
                                                {format(new Date(event.date), 'MMM d')}
                                            </p>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                            {popularEvents.length === 0 && <p className="text-sm text-gray-400">No events found.</p>}
                        </div>
                    </div>

                    {/* Recommended Clubs */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                        <h3 className="font-bold text-gray-800 mb-4 flex items-center">
                            <Users className="w-4 h-4 mr-2 text-indigo-500" />
                            Recommended Clubs for You
                        </h3>
                        <div className="space-y-4">
                            {recommendedClubs.map(club => (
                                <div key={club.id} className="flex items-center justify-between">
                                    <div className="flex items-center gap-3 overflow-hidden">
                                        <img src={club.image_url || 'https://via.placeholder.com/40'} alt="" className="w-10 h-10 rounded-full bg-gray-100 object-cover" />
                                        <div className="min-w-0">
                                            <h4 className="font-bold text-gray-900 text-sm truncate">{club.name}</h4>
                                            <p className="text-xs text-gray-500 truncate">{club.category}</p>
                                        </div>
                                    </div>
                                    <Link to={`/clubs/${club.id}`} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                                        <ArrowRight className="w-4 h-4" />
                                    </Link>
                                </div>
                            ))}
                            {recommendedClubs.length === 0 && <p className="text-sm text-gray-400">No new clubs to recommend.</p>}
                        </div>
                        <Link to="/clubs" className="block text-center text-sm font-semibold text-gray-500 hover:text-indigo-600 mt-4 pt-4 border-t border-gray-50 transition-colors">
                            View All Clubs
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Home;

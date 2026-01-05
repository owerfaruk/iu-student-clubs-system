import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { User, Mail, Shield, Calendar, Edit2, Loader2, Award } from 'lucide-react';
import { format } from 'date-fns';

const UserProfile = () => {
    const { user, profile } = useAuth();
    const navigate = useNavigate();
    const [joinedClubs, setJoinedClubs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchUserData();
    }, [user]);

    const fetchUserData = async () => {
        try {
            const { data, error } = await supabase
                .from('club_members')
                .select(`
          club_id,
          joined_at,
          clubs (
            id,
            name,
            image_url,
            category
          )
        `)
                .eq('user_id', user.id);

            if (error) throw error;
            setJoinedClubs(data);
        } catch (error) {
            console.error('Error fetching profile data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Profile Header */}
            <div className="bg-white rounded-3xl shadow-xl overflow-hidden relative">
                <div className="h-32 bg-gradient-to-r from-indigo-600 to-purple-600"></div>
                <div className="px-8 pb-8">
                    <div className="relative flex justify-between items-end -mt-12 mb-6">
                        <div className="p-1 bg-white rounded-full">
                            <div className="w-24 h-24 rounded-full bg-gray-200 border-4 border-white overflow-hidden shadow-lg">
                                {profile?.avatar_url ? (
                                    <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full bg-gradient-to-tr from-indigo-100 to-purple-100 flex items-center justify-center text-3xl font-bold text-indigo-600">
                                        {profile?.full_name?.charAt(0)}
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>

                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{profile?.full_name}</h1>
                        <p className="text-gray-500">{user.email}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                        <div className="flex items-center p-4 bg-gray-50 rounded-2xl border border-gray-100">
                            <div className="p-3 bg-white rounded-xl shadow-sm mr-4 text-indigo-600">
                                <Shield className="w-6 h-6" />
                            </div>
                            <div>
                                <div className="text-sm text-gray-500 font-medium">Role</div>
                                <div className="font-bold text-gray-900 capitalize">{profile?.role}</div>
                            </div>
                        </div>

                        <div className="flex items-center p-4 bg-gray-50 rounded-2xl border border-gray-100">
                            <div className="p-3 bg-white rounded-xl shadow-sm mr-4 text-purple-600">
                                <Calendar className="w-6 h-6" />
                            </div>
                            <div>
                                <div className="text-sm text-gray-500 font-medium">Joined</div>
                                <div className="font-bold text-gray-900">
                                    {profile?.created_at ? format(new Date(profile.created_at), 'MMMM yyyy') : 'N/A'}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center p-4 bg-gray-50 rounded-2xl border border-gray-100">
                            <div className="p-3 bg-white rounded-xl shadow-sm mr-4 text-green-600">
                                <Award className="w-6 h-6" />
                            </div>
                            <div>
                                <div className="text-sm text-gray-500 font-medium">Clubs Joined</div>
                                <div className="font-bold text-gray-900">{joinedClubs.length}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Joined Clubs */}
            <div>
                <h2 className="text-xl font-bold text-gray-800 mb-4 px-2">Joined Clubs</h2>
                {joinedClubs.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {joinedClubs.map(({ clubs: club, joined_at }) => (
                            <div
                                key={club.id}
                                onClick={() => navigate(`/clubs/${club.id}`)}
                                className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex items-center space-x-4 cursor-pointer hover:shadow-md hover:bg-gray-50 transition-all group"
                            >
                                <img
                                    src={club.image_url || 'https://via.placeholder.com/60'}
                                    alt={club.name}
                                    className="w-16 h-16 rounded-lg object-cover bg-gray-100 group-hover:scale-105 transition-transform"
                                />
                                <div>
                                    <h3 className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{club.name}</h3>
                                    <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                                        {club.category}
                                    </span>
                                    <p className="text-xs text-gray-400 mt-1">
                                        Joined {format(new Date(joined_at), 'MMM d, yyyy')}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white p-8 rounded-2xl border border-dashed border-gray-200 text-center">
                        <p className="text-gray-500">You haven't joined any clubs yet.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default UserProfile;

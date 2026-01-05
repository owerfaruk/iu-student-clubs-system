import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { Loader2, Trash2, UserX, Search } from 'lucide-react';
import { format } from 'date-fns';

const ManageMembers = () => {
    const { user } = useAuth();
    const [clubs, setClubs] = useState([]);
    const [selectedClubId, setSelectedClubId] = useState('');
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchMyClubs();
    }, [user]);

    useEffect(() => {
        if (selectedClubId) {
            fetchMembers(selectedClubId);
        }
    }, [selectedClubId]);

    const fetchMyClubs = async () => {
        const { data } = await supabase
            .from('clubs')
            .select('id, name')
            .eq('president_id', user.id);

        if (data && data.length > 0) {
            setClubs(data);
            setSelectedClubId(data[0].id);
        }
    };

    const fetchMembers = async (clubId) => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('club_members')
                .select(`
          id,
          joined_at,
          user_id,
          profiles (
            full_name,
            email,
            avatar_url
          )
        `)
                .eq('club_id', clubId);

            if (error) throw error;
            setMembers(data);
        } catch (error) {
            console.error('Error fetching members:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleKickMember = async (memberId, userId, memberName) => {
        if (!window.confirm(`Are you sure you want to remove ${memberName} from the club?`)) return;

        try {
            // 1. Delete member
            const { error } = await supabase
                .from('club_members')
                .delete()
                .eq('id', memberId);

            if (error) throw error;

            // 2. Notify user
            const clubName = clubs.find(c => c.id === selectedClubId)?.name;
            await supabase
                .from('notifications')
                .insert({
                    user_id: userId,
                    message: `You have been removed from ${clubName}.`,
                    is_read: false
                });

            // 3. Update UI
            setMembers(prev => prev.filter(m => m.id !== memberId));
            alert(`${memberName} has been removed.`);
        } catch (error) {
            console.error('Error removing member:', error);
            alert('Failed to remove member.');
        }
    };

    const filteredMembers = members.filter(m =>
        m.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.profiles?.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (clubs.length === 0) {
        return <div className="text-center p-12 text-gray-500">You do not manage any clubs.</div>;
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Manage Members</h1>
                    <p className="text-gray-500 text-sm">Oversee membership for your clubs.</p>
                </div>

                <select
                    value={selectedClubId}
                    onChange={(e) => setSelectedClubId(e.target.value)}
                    className="px-4 py-2 rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none bg-white font-medium"
                >
                    {clubs.map(club => (
                        <option key={club.id} value={club.id}>{club.name}</option>
                    ))}
                </select>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Toolbar */}
                <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                    <div className="relative w-full max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                            type="text"
                            placeholder="Search members..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 focus:border-indigo-500 outline-none text-sm"
                        />
                    </div>
                    <div className="ml-4 text-sm text-gray-500 font-medium">
                        Total: {members.length}
                    </div>
                </div>

                {/* Table */}
                {loading ? (
                    <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
                ) : filteredMembers.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                                    <th className="px-6 py-3 font-semibold">Member</th>
                                    <th className="px-6 py-3 font-semibold">Joined Date</th>
                                    <th className="px-6 py-3 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filteredMembers.map((member) => (
                                    <tr key={member.id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center space-x-3">
                                                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-indigo-600 font-bold overflow-hidden">
                                                    {member.profiles?.avatar_url ? (
                                                        <img src={member.profiles.avatar_url} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                        member.profiles?.full_name?.charAt(0)
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-gray-900">{member.profiles?.full_name}</div>
                                                    <div className="text-xs text-gray-500">{member.profiles?.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {format(new Date(member.joined_at), 'MMM d, yyyy')}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {member.user_id !== user.id ? (
                                                <button
                                                    onClick={() => handleKickMember(member.id, member.user_id, member.profiles?.full_name)}
                                                    className="text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-colors"
                                                    title="Kick Member"
                                                >
                                                    <Trash2 className="w-5 h-5" />
                                                </button>
                                            ) : (
                                                <span className="text-xs text-gray-400 font-medium px-2 py-1 bg-gray-100 rounded-md">President</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="p-12 text-center text-gray-400 flex flex-col items-center">
                        <UserX className="w-12 h-12 mb-3 opacity-50" />
                        <p>No members found.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ManageMembers;

import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus, Loader2, MapPin, Users, Info } from 'lucide-react';

const CreateEvent = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [clubs, setClubs] = useState([]);
    const [formData, setFormData] = useState({
        club_id: '',
        title: '',
        description: '',
        date: '',
        time: '',
        location: '',
        capacity: 100,
        image_url: ''
    });

    useEffect(() => {
        fetchMyClubs();
    }, [user]);

    const fetchMyClubs = async () => {
        // Only fetch clubs where I am the president
        const { data } = await supabase
            .from('clubs')
            .select('id, name')
            .eq('president_id', user.id);

        if (data && data.length > 0) {
            setClubs(data);
            // Only set default club if not already selected
            setFormData(prev => {
                if (prev.club_id) return prev;
                return { ...prev, club_id: data[0].id };
            });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.club_id || !formData.title || !formData.date || !formData.time) return;

        setLoading(true);
        try {
            const dateTime = new Date(`${formData.date}T${formData.time}`).toISOString();

            // Check if date is in the past
            if (new Date(dateTime) < new Date()) {
                alert("You cannot create an event in the past. Please select a future date.");
                setLoading(false);
                return;
            }

            const clubName = clubs.find(c => c.id === formData.club_id)?.name;

            // 1. Create the event
            const { data: eventData, error } = await supabase
                .from('events')
                .insert({
                    club_id: formData.club_id,
                    title: formData.title,
                    description: formData.description,
                    date: dateTime,
                    location: formData.location,
                    capacity: formData.capacity,
                    image_url: formData.image_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
                    created_by: user.id
                })
                .select()
                .single();

            if (error) throw error;

            if (error) throw error;

            // 2. Auto-register the president for the event
            try {
                const { error: regError } = await supabase
                    .from('event_registrations')
                    .insert({
                        event_id: eventData.id,
                        user_id: user.id,
                        qr_code_data: `${eventData.id}-${user.id}`
                    });

                if (regError) console.error('Error auto-registering president:', regError);
            } catch (err) {
                console.error('Auto-registration failed:', err);
            }

            // 3. Fetch all club members to notify
            const { data: members, error: memberError } = await supabase
                .from('club_members')
                .select('user_id')
                .eq('club_id', formData.club_id);

            if (!memberError && members && members.length > 0) {
                // Prepare notifications
                const notifications = members.map(m => ({
                    user_id: m.user_id,
                    message: `New Event: "${formData.title}" by ${clubName}. Register now!`,
                    is_read: false,
                    created_at: new Date().toISOString()
                }));

                // Insert notifications
                const { error: notifError } = await supabase
                    .from('notifications')
                    .insert(notifications);

                if (notifError) console.error('Error sending notifications:', notifError);
            }

            alert('Event created and members notified!');
            navigate('/events');
        } catch (error) {
            console.error('Error creating event:', error);
            alert('Failed to create event: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    if (clubs.length === 0) {
        return (
            <div className="p-8 text-center bg-white rounded-2xl shadow-lg border border-red-100">
                <h3 className="text-xl font-bold text-gray-800 mb-2">Access Denied</h3>
                <p className="text-gray-500 mb-4">You must be a Club President to create events.</p>
                <button onClick={() => navigate('/create-club')} className="text-indigo-600 font-semibold hover:underline">
                    Create a Club Verification
                </button>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto">
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
                <div className="bg-indigo-600 p-8 text-white flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold mb-2">Create New Event</h1>
                        <p className="text-indigo-100">Schedule an event and notify your members.</p>
                        <p className="text-green-300">If you want to delete the event you created, you can delete it from the event details!</p>
                    </div>
                    <CalendarPlus className="w-12 h-12 text-white/20" />
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Hosting Club</label>
                            <select
                                required
                                value={formData.club_id}
                                onChange={(e) => setFormData(prev => ({ ...prev, club_id: e.target.value }))}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all bg-white"
                            >
                                {clubs.map(club => (
                                    <option key={club.id} value={club.id}>{club.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Event Title</label>
                            <input
                                type="text"
                                required
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                                placeholder="e.g., Annual Tech Summit"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Date</label>
                            <input
                                type="date"
                                required
                                value={formData.date}
                                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Time</label>
                            <input
                                type="time"
                                required
                                value={formData.time}
                                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Location</label>
                            <div className="relative">
                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                    type="text"
                                    required
                                    value={formData.location}
                                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                                    placeholder="e.g., Main Auditorium"
                                />
                            </div>
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                            <textarea
                                required
                                rows={3}
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all resize-none"
                                placeholder="Event details..."
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Capacity</label>
                            <div className="relative">
                                <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                                <input
                                    type="number"
                                    min="1"
                                    required
                                    value={formData.capacity}
                                    onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Image URL</label>
                            <input
                                type="url"
                                value={formData.image_url}
                                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                                placeholder="https://..."
                            />
                        </div>
                    </div>

                    <div className="bg-blue-50 text-blue-800 p-4 rounded-xl flex items-start text-sm">
                        <Info className="w-5 h-5 mr-2 flex-shrink-0 mt-0.5" />
                        Creating this event will automatically send a notification to all members of the selected club.
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-indigo-600 text-white font-bold py-4 rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 flex items-center justify-center"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                                Publishing...
                            </>
                        ) : (
                            'Publish Event'
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default CreateEvent;

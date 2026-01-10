import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { Send, MessageSquare, Hash, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

const GIF_URL = 'https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExaDNvdnk3dXZrNG93cG00eWY3YXMzeXJuN3F5djZneno3bG1hNmZ0dyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/tIeCLkB8geYtW/giphy.gif';
// const GIF_URL = 'https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExdWxkeDF2MTIzajRxcTZlYndpMnB6eWFja2tpMThob2NwMzB5NTY5dyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/77M1vQdcHPDTOFw706/giphy.gif';

const CommunityChat = () => {
    const { user } = useAuth();
    const [clubs, setClubs] = useState([]);
    const [selectedClub, setSelectedClub] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [isGifTabOpen, setIsGifTabOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const messagesEndRef = useRef(null);
    const subscriptionRef = useRef(null);

    useEffect(() => {
        fetchJoinedClubs();
    }, [user]);

    useEffect(() => {
        if (selectedClub) {
            fetchMessages(selectedClub.id);
            subscribeToMessages(selectedClub.id);
        }
        return () => {
            if (subscriptionRef.current) supabase.removeChannel(subscriptionRef.current);
        };
    }, [selectedClub]);

    // Scroll to bottom on new message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const fetchJoinedClubs = async () => {
        try {
            const { data, error } = await supabase
                .from('club_members')
                .select(`
          club_id,
          clubs (
            id,
            name,
            image_url
          )
        `)
                .eq('user_id', user.id);

            if (error) throw error;

            const formattedClubs = data.map(m => m.clubs);
            setClubs(formattedClubs);
            if (formattedClubs.length > 0) setSelectedClub(formattedClubs[0]);
        } catch (error) {
            console.error('Error fetching clubs:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchMessages = async (clubId) => {
        try {
            const { data, error } = await supabase
                .from('messages')
                .select(`
          *,
          profiles (full_name, avatar_url)
        `)
                .eq('club_id', clubId)
                .order('created_at', { ascending: true })
                .limit(50);

            if (error) throw error;
            setMessages(data);
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    const subscribeToMessages = (clubId) => {
        if (subscriptionRef.current) supabase.removeChannel(subscriptionRef.current);

        subscriptionRef.current = supabase
            .channel(`chat:${clubId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                    filter: `club_id=eq.${clubId}`
                },
                async (payload) => {
                    // Check if message already exists to verify duplication from manual insert
                    const exists = messages.some(msg => msg.id === payload.new.id);
                    // Note: 'messages' in closure might be stale. Better to check in setState.

                    // Fetch sender profile for the new message
                    const { data: userData } = await supabase
                        .from('profiles')
                        .select('full_name, avatar_url')
                        .eq('id', payload.new.user_id)
                        .single();

                    const newMsg = { ...payload.new, profiles: userData };

                    setMessages(prev => {
                        if (prev.some(msg => msg.id === newMsg.id)) return prev;
                        return [...prev, newMsg];
                    });
                }
            )
            .subscribe();
    };

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedClub) return;

        const msgContent = newMessage.trim();
        setNewMessage(''); // Optimistic clear

        try {
            // Optimistically update UI or wait for response? 
            // User requested "immediately" -> Let's update after successful insert (fast enough) or optimistic.
            // We'll wait for insert to get ID, then update.

            const { data, error } = await supabase
                .from('messages')
                .insert({
                    club_id: selectedClub.id,
                    user_id: user.id,
                    content: msgContent
                })
                .select()
                .single();

            if (error) throw error;

            // Failsafe: Re-fetch messages to ensure UI is in sync
            await fetchMessages(selectedClub.id);

        } catch (error) {
            console.error('Error sending message:', error);
            alert('Failed to send message');
        }
    };

    const handleSendGif = async () => {
        if (!selectedClub) return;

        try {
            const { error } = await supabase
                .from('messages')
                .insert({
                    club_id: selectedClub.id,
                    user_id: user.id,
                    content: GIF_URL
                });

            if (error) throw error;

            setIsGifTabOpen(false);
            await fetchMessages(selectedClub.id);
        } catch (error) {
            console.error('Error sending GIF:', error);
            alert('Failed to send GIF');
        }
    };

    if (loading) return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;

    if (clubs.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-[calc(100vh-8rem)] bg-white rounded-2xl border border-dashed border-gray-200">
                <MessageSquare className="w-16 h-16 text-gray-300 mb-4" />
                <h3 className="text-xl font-semibold text-gray-800 mb-2">No Communities Joined</h3>
                <p className="text-gray-500 mb-6">Join a club to participate in community chats.</p>
                <a href="/clubs" className="px-6 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
                    Explore Clubs
                </a>
            </div>
        );
    }

    return (
        <div className="flex h-[calc(100vh-8rem)] bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
            {/* Sidebar - Channel List */}
            <div className="w-80 border-r border-gray-200 bg-gray-50 flex flex-col">
                <div className="p-4 border-b border-gray-200 bg-white">
                    <h2 className="font-bold text-gray-800">Your Communities</h2>
                </div>
                <div className="overflow-y-auto flex-1 p-3 space-y-2">
                    {clubs.map(club => (
                        <button
                            key={club.id}
                            onClick={() => setSelectedClub(club)}
                            className={`w-full flex items-center space-x-3 p-3 rounded-xl transition-all text-left ${selectedClub?.id === club.id
                                ? 'bg-white shadow-md ring-1 ring-gray-100'
                                : 'hover:bg-gray-200/50'
                                }`}
                        >
                            <img
                                src={club.image_url || 'https://via.placeholder.com/40'}
                                alt={club.name}
                                className="w-10 h-10 rounded-full object-cover border border-gray-200 bg-white"
                            />
                            <div className="min-w-0">
                                <div className="text-sm font-semibold text-gray-900 truncate">{club.name}</div>
                                <div className="text-xs text-gray-500 flex items-center">
                                    <Hash className="w-3 h-3 mr-0.5" /> general
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col bg-white">
                {/* Chat Header */}
                <div className="h-16 border-b border-gray-200 flex items-center justify-between px-6 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
                    <div className="flex items-center space-x-3">
                        <Hash className="w-5 h-5 text-gray-400" />
                        <span className="font-bold text-gray-800">{selectedClub?.name}</span>
                        <span className="text-gray-400 text-sm">#general</span>
                    </div>

                </div>

                {/* Messages List */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {messages.map((msg, idx) => {
                        const isMe = msg.user_id === user.id;
                        const showAvatar = idx === 0 || messages[idx - 1].user_id !== msg.user_id;

                        return (
                            <div key={msg.id} className={`flex space-x-3 ${isMe ? 'items-end flex-row-reverse space-x-reverse' : 'items-end'}`}>
                                {/* Avatar */}
                                <div className={`w-8 h-8 rounded-full flex-shrink-0 ${showAvatar ? 'visible' : 'invisible'}`}>
                                    {msg.profiles?.avatar_url ? (
                                        <img src={msg.profiles.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
                                    ) : (
                                        <div className="w-full h-full rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600">
                                            {msg.profiles?.full_name?.charAt(0)}
                                        </div>
                                    )}
                                </div>

                                {/* Bubble */}
                                <div className={`flex flex-col max-w-[70%] ${isMe ? 'items-end' : 'items-start'}`}>
                                    {showAvatar && !isMe && (
                                        <span className="text-xs text-gray-500 ml-1 mb-1">{msg.profiles?.full_name}</span>
                                    )}
                                    <div className={`px-4 py-2.5 rounded-2xl break-words text-sm shadow-sm ${isMe
                                        ? 'bg-indigo-600 text-white rounded-br-none'
                                        : 'bg-gray-100 text-gray-900 rounded-bl-none'
                                        }`}>
                                        {msg.content === GIF_URL ? (
                                            <img
                                                src={GIF_URL}
                                                alt="GIF content"
                                                className="rounded-lg max-w-[200px] w-full object-cover"
                                            />
                                        ) : (
                                            msg.content
                                        )}
                                    </div>
                                    <span className="text-[10px] text-gray-300 mt-1 px-1">
                                        {format(new Date(msg.created_at), 'h:mm a')}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 border-t border-gray-200 bg-gray-50 relative">
                    {isGifTabOpen && (
                        <div className="absolute bottom-full left-4 mb-2 p-3 bg-white rounded-xl shadow-xl border border-gray-200 z-20 animate-in fade-in slide-in-from-bottom-2 duration-200">
                            <div className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider">Select GIF</div>
                            <button
                                onClick={handleSendGif}
                                className="block hover:opacity-90 transition-opacity transform active:scale-95 transition-transform"
                            >
                                <img
                                    src={GIF_URL}
                                    alt="Select this GIF"
                                    className="w-32 h-32 object-cover rounded-lg border border-gray-100"
                                />
                            </button>
                        </div>
                    )}
                    <form onSubmit={handleSendMessage} className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setIsGifTabOpen(!isGifTabOpen)}
                            className={`px-3 py-2 rounded-xl transition-all shadow-sm border font-bold text-xs tracking-wide flex items-center justify-center ${isGifTabOpen
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-indigo-200'
                                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                                }`}
                        >
                            GIF
                        </button>
                        <input
                            type="text"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder={`Message #${selectedClub?.name || 'chat'}...`}
                            className="flex-1 px-4 py-3 rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all shadow-sm"
                        />
                        <button
                            type="submit"
                            disabled={!newMessage.trim()}
                            className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md"
                        >
                            <Send className="w-5 h-5" />
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default CommunityChat;

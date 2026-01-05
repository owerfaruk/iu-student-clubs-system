import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import {
    format,
    startOfWeek,
    endOfWeek,
    startOfMonth,
    endOfMonth,
    eachDayOfInterval,
    isSameMonth,
    isSameDay,
    addMonths,
    subMonths,
    addWeeks,
    subWeeks,
    parseISO
} from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

const EventsCalendar = () => {
    const { user } = useAuth();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [view, setView] = useState('month'); // 'month' or 'week'
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchRegisteredEvents();
    }, [user]);

    const fetchRegisteredEvents = async () => {
        try {
            // Fetch only events user is registered for
            // Logic: Get event_registrations -> join events
            const { data, error } = await supabase
                .from('event_registrations')
                .select(`
          events (
            id,
            title,
            date,
            location,
            clubs (name)
          )
        `)
                .eq('user_id', user.id);

            if (error) throw error;

            const formattedEvents = data.map(reg => ({
                ...reg.events,
                date: parseISO(reg.events.date) // Ensure date object
            }));

            setEvents(formattedEvents);
        } catch (error) {
            console.error('Error fetching calendar events:', error);
        } finally {
            setLoading(false);
        }
    };

    // Calendar Navigation Logic
    const nextPeriod = () => {
        setCurrentDate(prev => view === 'month' ? addMonths(prev, 1) : addWeeks(prev, 1));
    };

    const prevPeriod = () => {
        setCurrentDate(prev => view === 'month' ? subMonths(prev, 1) : subWeeks(prev, 1));
    };

    const today = () => setCurrentDate(new Date());

    // Generate Days
    const start = view === 'month' ? startOfWeek(startOfMonth(currentDate)) : startOfWeek(currentDate);
    const end = view === 'month' ? endOfWeek(endOfMonth(currentDate)) : endOfWeek(currentDate);

    const days = eachDayOfInterval({ start, end });

    const getEventsForDay = (day) => {
        return events.filter(event => isSameDay(event.date, day));
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-[calc(100vh-100px)]">
            {/* Calendar Header */}
            <div className="p-6 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">
                        {format(currentDate, view === 'month' ? 'MMMM yyyy' : "'Week of' MMM d, yyyy")}
                    </h2>
                    <p className="text-gray-500 text-sm">Your Registered Events Schedule</p>
                </div>

                <div className="flex items-center space-x-4">
                    <div className="bg-gray-100 p-1 rounded-lg flex text-sm font-medium">
                        <button
                            onClick={() => setView('month')}
                            className={`px-3 py-1.5 rounded-md transition-all ${view === 'month' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Month
                        </button>
                        <button
                            onClick={() => setView('week')}
                            className={`px-3 py-1.5 rounded-md transition-all ${view === 'week' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Week
                        </button>
                    </div>

                    <div className="flex items-center space-x-2">
                        <button onClick={prevPeriod} className="p-2 hover:bg-gray-100 rounded-full text-gray-600">
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button onClick={today} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50 text-gray-700">
                            Today
                        </button>
                        <button onClick={nextPeriod} className="p-2 hover:bg-gray-100 rounded-full text-gray-600">
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Days Grid Header */}
            <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="py-3 text-center text-sm font-semibold text-gray-500 uppercase tracking-wider">
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar Grid */}
            <div className={`grid grid-cols-7 flex-1 overflow-y-auto ${view === 'month' ? 'auto-rows-fr' : 'h-full'}`}>
                {days.map((day, dayIdx) => {
                    const dayEvents = getEventsForDay(day);
                    const isCurrentMonth = isSameMonth(day, currentDate);

                    return (
                        <div
                            key={day.toString()}
                            className={`min-h-[120px] border-b border-r border-gray-100 p-2 transition-colors relative group
                ${!isCurrentMonth && view === 'month' ? 'bg-gray-50/50' : 'bg-white'}
                ${isSameDay(day, new Date()) ? 'bg-indigo-50/30' : ''}
              `}
                        >
                            <div className={`flex justify-between items-start mb-2 ${!isCurrentMonth && view === 'month' ? 'opacity-30' : ''}`}>
                                <span className={`
                  w-7 h-7 flex items-center justify-center rounded-full text-sm font-bold
                  ${isSameDay(day, new Date()) ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-700'}
                `}>
                                    {format(day, 'd')}
                                </span>
                            </div>

                            <div className="space-y-1.5 overflow-hidden">
                                {dayEvents.map(event => (
                                    <Link
                                        to={`/events/${event.id}`}
                                        key={event.id}
                                        className="block px-2 py-1.5 bg-indigo-50 border border-indigo-100 hover:border-indigo-300 hover:shadow-sm rounded-md transition-all group/event"
                                    >
                                        <div className="flex items-center gap-1.5 mb-0.5">
                                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                                            <span className="text-xs font-bold text-indigo-900 truncate">{format(event.date, 'h:mm a')}</span>
                                        </div>
                                        <div className="text-xs text-gray-700 font-medium truncate pl-3">{event.title}</div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default EventsCalendar;

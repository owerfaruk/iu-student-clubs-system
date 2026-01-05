import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import {
    Home,
    Search,
    Compass,
    Calendar,
    User,
    PlusCircle,
    Users,
    LogOut,
    CalendarPlus,
    MessageSquare,
    Ticket,
    X
} from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
    const { profile } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const isActive = (path) => location.pathname === path;

    const NavItem = ({ to, icon: Icon, label }) => (
        <Link
            to={to}
            onClick={onClose} // Optional: Close menu on navigation
            className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group ${isActive(to)
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-600'
                }`}
        >
            <Icon className={`w-5 h-5 ${isActive(to) ? 'text-white' : 'text-gray-400 group-hover:text-indigo-600'}`} />
            <span className="font-medium">{label}</span>
        </Link>
    );

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        navigate('/login');
    };

    return (
        <>
            {/* Overlay for mobile */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden user-select-none"
                    onClick={onClose}
                    aria-hidden="true"
                />
            )}

            {/* Sidebar Container */}
            <div className={`
                fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 
                flex flex-col h-full transform transition-transform duration-300 ease-in-out
                ${isOpen ? 'translate-x-0' : '-translate-x-full'}
                lg:translate-x-0 lg:static lg:inset-auto lg:transform-none
            `}>
                <div className="p-6 relative">
                    {/* Close button for mobile */}
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 rounded-lg hover:bg-gray-100 lg:hidden"
                    >
                        <X className="w-5 h-5 text-gray-500" />
                    </button>

                    <div className="flex items-center justify-center">
                        <div className="w-30 h-30 flex items-center justify-center">
                            <img src="https://upload.wikimedia.org/wikipedia/tr/9/92/Istanbul_Universitesi.png" alt="iu logo"></img>
                        </div>
                    </div>
                </div>

                <nav className="flex-1 px-4 space-y-2 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200">
                    <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-4 px-2">Menu</div>
                    <NavItem to="/" icon={Home} label="Dashboard" />
                    <NavItem to="/clubs" icon={Compass} label="Explore Clubs" />
                    <NavItem to="/explore-events" icon={Search} label="Explore Events" />
                    <NavItem to="/events" icon={Calendar} label="Events Calendar" />
                    <NavItem to="/tickets" icon={Ticket} label="My Tickets" />
                    <NavItem to="/chat" icon={MessageSquare} label="Community Chat" />

                    {profile?.role === 'president' && (
                        <>
                            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-8 px-2">Management</div>
                            <NavItem to="/create-club" icon={PlusCircle} label="Create Club" />
                            <NavItem to="/create-event" icon={CalendarPlus} label="Create Event" />
                            <NavItem to="/manage-members" icon={Users} label="Manage Members" />
                        </>
                    )}
                </nav>

                <div className="p-4 border-t border-gray-100">
                    <NavItem to="/profile" icon={User} label="My Profile" />
                    <button
                        onClick={handleSignOut}
                        className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-gray-600 hover:bg-red-50 hover:text-red-600 transition-all mt-1 cursor-pointer"
                    >
                        <LogOut className="w-5 h-5" />
                        <span className="font-medium">Sign Out</span>
                    </button>
                </div>
            </div>
        </>
    );
}

export default Sidebar;

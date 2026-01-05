import { Users, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const ClubCard = ({ club }) => {
    return (
        <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden border border-gray-100 flex flex-col h-full">
            <div className="h-48 overflow-hidden relative group">
                <img
                    src={club.image_url || 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80'}
                    alt={club.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-semibold text-indigo-600 shadow-sm">
                    {club.category || 'General'}
                </div>
            </div>

            <div className="p-6 flex flex-col flex-grow">
                <h3 className="text-xl font-bold text-gray-800 mb-2 line-clamp-1">{club.name}</h3>
                <p className="text-gray-500 text-sm mb-4 line-clamp-2 flex-grow">{club.description}</p>

                <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-50">
                    <div className="flex items-center text-gray-400 text-sm">
                        <Users className="w-4 h-4 mr-1.5" />
                        <span>{club.members_count || 0} Members</span>
                    </div>

                    <Link
                        to={`/clubs/${club.id}`}
                        className="flex items-center text-indigo-600 font-semibold text-sm hover:text-indigo-800 transition-colors"
                    >
                        View Details
                        <ArrowRight className="w-4 h-4 ml-1.5" />
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default ClubCard;

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Login from './pages/auth/Login';
import RequireAuth from './components/auth/RequireAuth';

// Pages
import Home from './pages/dashboard/Home';
import ExploreClubs from './pages/clubs/ExploreClubs';
import ExploreEvents from './pages/events/ExploreEvents';
import ClubDetail from './pages/clubs/ClubDetail';
import EventDetail from './pages/events/EventDetail';
import QrPass from './pages/events/QrPass';
import EventsCalendar from './pages/events/EventsCalendar';
import CommunityChat from './pages/chat/CommunityChat';
import UserProfile from './pages/profile/UserProfile';
import CreateClub from './pages/clubs/CreateClub';
import CreateEvent from './pages/events/CreateEvent';
import ManageMembers from './pages/clubs/ManageMembers';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/" element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }>
          <Route index element={<Home />} />
          <Route path="clubs">
            <Route index element={<ExploreClubs />} />
            <Route path=":id" element={<ClubDetail />} />
          </Route>
          <Route path="explore-events" element={<ExploreEvents />} />
          <Route path="events" element={<EventsCalendar />} />
          <Route path="events/:id" element={<EventDetail />} />
          <Route path="tickets" element={<QrPass />} />
          <Route path="chat" element={<CommunityChat />} />
          <Route path="profile" element={<UserProfile />} />

          {/* President Only Routes */}
          <Route path="create-club" element={
            <RequireAuth role="president">
              <CreateClub />
            </RequireAuth>
          } />
          <Route path="create-event" element={
            <RequireAuth role="president">
              <CreateEvent />
            </RequireAuth>
          } />
          <Route path="manage-members" element={
            <RequireAuth role="president">
              <ManageMembers />
            </RequireAuth>
          } />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

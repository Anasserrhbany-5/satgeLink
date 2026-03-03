import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, 
  Award, 
  Calendar, 
  TrendingUp,
  Search,
  Bell,
  Filter
} from 'lucide-react';
import toast from 'react-hot-toast';
import Sidebar from '../components/sidebar';
import { StatCard, OfferCard } from '../components/card';
import Button from '../components/button';

const Dashboard = () => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : { name: 'Guest', role: 'student', program: 'Génie Informatique' };
  });

  const [stats, setStats] = useState([
    { title: 'Candidatures', value: '0', icon: <FileText className="h-6 w-6" />, color: 'blue', change: '+0%' },
    { title: 'Stages actifs', value: '0', icon: <Award className="h-6 w-6" />, color: 'green' },
    { title: 'Note moyenne', value: '--/20', icon: <TrendingUp className="h-6 w-6" />, color: 'purple', change: '+0%' },
    { title: 'Prochain RDV', value: '--', icon: <Calendar className="h-6 w-6" />, color: 'orange' },
  ]);

  const [offers, setOffers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

        // Fetch offers
        try {
          const offersRes = await fetch('http://localhost:8000/api/offers.php?action=list', { headers });
          if (offersRes.ok) {
            const offersData = await offersRes.json();
            if (Array.isArray(offersData)) {
              setOffers(offersData.slice(0, 2)); // Show only 2 recent offers
            }
          }
        } catch (err) {
          console.error('Error fetching offers:', err);
        }

        // Fetch candidatures
        try {
          const candRes = await fetch('http://localhost:8000/api/candidatures.php?action=list', { headers });
          if (candRes.ok) {
            const candData = await candRes.json();
            if (Array.isArray(candData)) {
              setApplications(candData);
              // Update stats
              setStats(prev => [
                { ...prev[0], value: candData.length.toString() },
                ...prev.slice(1)
              ]);
            }
          }
        } catch (err) {
          console.error('Error fetching candidatures:', err);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement du tableau de bord...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        <Sidebar userRole={user.role} onLogout={handleLogout} />
        
        <main className="flex-1 p-6">
          {/* Welcome Section */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Bonjour, {user.name} 👋
            </h1>
            <p className="text-gray-600">
              Bienvenue sur votre tableau de bord de gestion des stages
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, index) => (
              <StatCard
                key={index}
                title={stat.title}
                value={stat.value}
                icon={stat.icon}
                color={stat.color}
                change={stat.change}
                changeType="increase"
              />
            ))}
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold">Actions rapides</h2>
              <Link to="/offers" className="text-blue-600 hover:text-blue-800 font-medium">
                Voir tout →
              </Link>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link 
                to="/offers"
                className="bg-blue-50 hover:bg-blue-100 p-4 rounded-lg text-center transition"
              >
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Search className="h-6 w-6 text-blue-600" />
                </div>
                <p className="font-medium">Rechercher des offres</p>
              </Link>
              
              <button className="bg-green-50 hover:bg-green-100 p-4 rounded-lg text-center transition">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <FileText className="h-6 w-6 text-green-600" />
                </div>
                <p className="font-medium">Déposer un rapport</p>
              </button>
              
              <Link 
                to="/applications"
                className="bg-purple-50 hover:bg-purple-100 p-4 rounded-lg text-center transition"
              >
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Bell className="h-6 w-6 text-purple-600" />
                </div>
                <p className="font-medium">Mes candidatures</p>
              </Link>
              
              <button className="bg-orange-50 hover:bg-orange-100 p-4 rounded-lg text-center transition">
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Calendar className="h-6 w-6 text-orange-600" />
                </div>
                <p className="font-medium">Calendrier</p>
              </button>
            </div>
          </div>

          {/* Two Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Applications */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold">Candidatures récentes</h2>
                <Button variant="outline" size="small">
                  <Filter className="h-4 w-4 mr-1" />
                  Filtrer
                </Button>
              </div>
              
              <div className="space-y-4">
                {applications.map((app) => (
                  <div key={app.id} className="border rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-medium">{app.offer}</h4>
                        <p className="text-sm text-gray-600">{app.company}</p>
                      </div>
                      <span className={`text-sm px-3 py-1 rounded-full ${
                        app.status === 'accepted' ? 'bg-green-100 text-green-800' :
                        app.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {app.status === 'accepted' ? 'Accepté' :
                         app.status === 'pending' ? 'En attente' : 'Refusé'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">Postulé le {app.date}</span>
                      <Link 
                        to={`/applications/${app.id}`}
                        className="text-blue-600 hover:text-blue-800 text-sm"
                      >
                        Détails →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommended Offers */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold">Offres recommandées</h2>
                <Link to="/offers" className="text-blue-600 hover:text-blue-800 font-medium">
                  Voir tout →
                </Link>
              </div>
              
              <div className="space-y-6">
                {offers.map((offer) => (
                  <OfferCard
                    key={offer.id}
                    offer={offer}
                    onApply={handleApply}
                  />
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
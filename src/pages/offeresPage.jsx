import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, MapPin, Calendar, Users, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import Sidebar from '../components/sidebar';
import { OfferCard } from '../components/card';
import Button from '../components/button';

const OffersPage = () => {
  const [user] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : { name: 'Guest', role: 'student' };
  });

  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    location: '',
    duration: '',
    domain: '',
    search: ''
  });

  // Fetch offers on component mount
  useEffect(() => {
    const fetchOffers = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/offers.php?action=list');
        
        if (!response.ok) {
          console.error('API response error:', response.status, response.statusText);
          toast.error('Serveur API indisponible - assurez-vous que PHP est lancé');
          setOffers([]);
          setLoading(false);
          return;
        }

        const data = await response.json();
        
        if (!Array.isArray(data)) {
          console.warn('API returned non-array data:', data);
          setOffers([]);
        } else {
          setOffers(data);
        }
      } catch (error) {
        console.error('Error fetching offers:', error);
        if (error instanceof TypeError && error.message.includes('fetch')) {
          toast.error('❌ Erreur de connexion - Serveur PHP non accessible\nLancez: php -S localhost:8000 dans le dossier /api');
        } else {
          toast.error('Erreur lors du chargement des offres');
        }
        setOffers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchOffers();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  const handleApply = (offerId) => {
    // Navigate to the application form for this offer
    navigate(`/offers/${offerId}/apply`);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement des offres...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        <Sidebar userRole={user.role} onLogout={handleLogout} />
        
        <main className="flex-1 p-6">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Offres de stage disponibles
            </h1>
            <p className="text-gray-600">
              Trouvez le stage idéal pour votre parcours professionnel
            </p>
          </div>

          {/* Search and Filters */}
          <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="search"
                  placeholder="Rechercher par métier, compétence, entreprise..."
                  className="input-field pl-12"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                />
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center">
                <Filter className="h-4 w-4 text-gray-500 mr-2" />
                <select 
                  className="input-field min-w-[150px]"
                  value={filters.location}
                  onChange={(e) => handleFilterChange('location', e.target.value)}
                >
                  <option value="">Localisation</option>
                  <option value="rabat">Rabat</option>
                  <option value="sale">Salé</option>
                  <option value="kenitra">Kénitra</option>
                  <option value="remote">Remote</option>
                </select>
              </div>

              <select 
                className="input-field min-w-[150px]"
                value={filters.duration}
                onChange={(e) => handleFilterChange('duration', e.target.value)}
              >
                <option value="">Durée</option>
                <option value="1-3">1-3 mois</option>
                <option value="4-6">4-6 mois</option>
                <option value="6+">6+ mois</option>
              </select>

              <select 
                className="input-field min-w-[150px]"
                value={filters.domain}
                onChange={(e) => handleFilterChange('domain', e.target.value)}
              >
                <option value="">Domaine</option>
                <option value="informatique">Informatique</option>
                <option value="marketing">Marketing</option>
                <option value="finance">Finance</option>
                <option value="engineering">Ingénierie</option>
              </select>

              <Button variant="outline">
                Réinitialiser
              </Button>
            </div>
          </div>

          {/* Results Info */}
          <div className="flex justify-between items-center mb-6">
            <p className="text-gray-600">
              {offers.length} offres trouvées
            </p>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">Trier par:</span>
              <select className="input-field text-sm">
                <option>Pertinence</option>
                <option>Date de publication</option>
                <option>Durée</option>
                <option>Entreprise</option>
              </select>
            </div>
          </div>

          {/* Offers Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {offers.map((offer) => (
              <OfferCard
                key={offer.id}
                offer={offer}
                onApply={handleApply}
              />
            ))}
          </div>

          {/* Pagination */}
          <div className="flex justify-center">
            <nav className="flex items-center space-x-2">
              <Button variant="outline" size="small" disabled>
                Précédent
              </Button>
              
              <Button variant="primary" size="small">
                1
              </Button>
              
              <Button variant="outline" size="small">
                2
              </Button>
              
              <Button variant="outline" size="small">
                3
              </Button>
              
              <span className="px-3">...</span>
              
              <Button variant="outline" size="small">
                10
              </Button>
              
              <Button variant="outline" size="small">
                Suivant
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </nav>
          </div>

          {/* No Results */}
          {offers.length === 0 && (
            <div className="text-center py-12">
              <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Search className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Aucune offre trouvée</h3>
              <p className="text-gray-600 mb-6">
                Aucune offre ne correspond à vos critères de recherche
              </p>
              <Button onClick={() => setFilters({ location: '', duration: '', domain: '', search: '' })}>
                Réinitialiser les filtres
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default OffersPage;
import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Building, Users, ArrowRight, Shield, BarChart, Zap } from 'lucide-react';
import { StatCard } from '../components/card';

const HomePage = () => {
  const stats = [
    { title: 'Offres actives', value: '256', icon: <Briefcase className="h-6 w-6" />, color: 'blue' },
    { title: 'Étudiants', value: '1,842', icon: <GraduationCap className="h-6 w-6" />, color: 'green' },
    { title: 'Entreprises', value: '128', icon: <Building className="h-6 w-6" />, color: 'purple' },
    { title: 'Taux de succès', value: '92%', icon: <BarChart className="h-6 w-6" />, color: 'orange' },
  ];

  const features = [
    {
      icon: <Shield className="h-8 w-8" />,
      title: 'Sécurisé',
      description: 'Données protégées avec authentification avancée et chiffrement'
    },
    {
      icon: <Zap className="h-8 w-8" />,
      title: 'Automatisé',
      description: 'Processus de gestion automatisés avec triggers MySQL'
    },
    {
      icon: <Users className="h-8 w-8" />,
      title: 'Collaboratif',
      description: 'Interface multi-acteurs pour une gestion simplifiée'
    }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 to-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Plateforme de Gestion des Stages
            <span className="block text-blue-600 mt-2">Région Rabat-Salé-Kénitra</span>
          </h1>
          <p className="text-xl text-gray-600 mb-10 max-w-3xl mx-auto">
            Centralisez, automatisez et sécurisez la gestion des stages pour étudiants, 
            entreprises et établissements d'enseignement.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register?role=student"
              className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 font-medium text-lg inline-flex items-center justify-center"
            >
              Commencer maintenant
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
            <Link
              to="/offers"
              className="bg-white text-blue-600 border border-blue-600 px-8 py-3 rounded-lg hover:bg-blue-50 font-medium text-lg"
            >
              Voir les offres
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <StatCard
                key={index}
                title={stat.title}
                value={stat.value}
                icon={stat.icon}
                color={stat.color}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Pourquoi choisir StageConnect ?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center">
                <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                  <div className="text-blue-600">
                    {feature.icon}
                  </div>
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-blue-800 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-6">Prêt à commencer ?</h2>
          <p className="text-xl mb-10 max-w-2xl mx-auto">
            Rejoignez la plateforme officielle de gestion des stages de la région RSK
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register?role=student"
              className="bg-white text-blue-600 px-8 py-3 rounded-lg hover:bg-gray-100 font-medium text-lg"
            >
              Je suis étudiant
            </Link>
            <Link
              to="/register?role=company"
              className="bg-transparent border-2 border-white text-white px-8 py-3 rounded-lg hover:bg-white hover:text-blue-600 font-medium text-lg"
            >
              Je suis entreprise
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

// Import manquant
import { Briefcase } from 'lucide-react';

export default HomePage;
import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  Users,
  Settings,
  BarChart3,
  Award,
  Calendar,
  LogOut
} from 'lucide-react';

const Sidebar = ({ userRole = 'student', onLogout }) => {
  const getNavItems = () => {
    const items = [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Tableau de bord' },
    ];

    if (userRole === 'student') {
      return [
        ...items,
        { to: '/offers', icon: Briefcase, label: 'Offres de stage' },
        { to: '/applications', icon: FileText, label: 'Mes candidatures' },
        { to: '/internships', icon: Award, label: 'Mes stages' },
        { to: '/calendar', icon: Calendar, label: 'Calendrier' },
        { to: '/settings', icon: Settings, label: 'Paramètres' },
      ];
    }

    if (userRole === 'company') {
      return [
        ...items,
        { to: '/offers', icon: Briefcase, label: 'Mes offres' },
        { to: '/applications', icon: Users, label: 'Candidatures' },
        { to: '/internships', icon: Award, label: 'Stagiaires' },
        { to: '/settings', icon: Settings, label: 'Paramètres' },
      ];
    }

    if (userRole === 'admin') {
      return [
        ...items,
        { to: '/users', icon: Users, label: 'Utilisateurs' },
        { to: '/offers', icon: Briefcase, label: 'Offres' },
        { to: '/statistics', icon: BarChart3, label: 'Statistiques' },
        { to: '/settings', icon: Settings, label: 'Paramètres' },
      ];
    }

    return items;
  };

  const navItems = getNavItems();

  return (
    <aside className="bg-white border-r w-64 min-h-screen hidden lg:block">
      <div className="p-6 border-b">
        <h2 className="text-lg font-semibold text-gray-800">Navigation</h2>
        <p className="text-sm text-gray-500 mt-1 capitalize">{userRole}</p>
      </div>
      
      <nav className="p-4">
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`
                }
              >
                <item.icon className="h-5 w-5 mr-3" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Logout Button */}
        {onLogout && (
          <button
            onClick={onLogout}
            className="flex items-center w-full px-4 py-3 mt-8 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut className="h-5 w-5 mr-3" />
            <span>Déconnexion</span>
          </button>
        )}
      </nav>
    </aside>
  );
};

export default Sidebar;
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, GraduationCap, Building2, User } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../components/button';

const RegisterPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const defaultRole = searchParams.get('role') || 'student';

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: defaultRole,
    acceptTerms: false,
    // company fields
    raison_sociale: '',
    secteur: '',
    localisation: '',
    telephone: '',
    contact_email: '',
    // student fields
    numero_carte_nationale: ''
  });

  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    if (formData.role === 'company') {
      if (!formData.raison_sociale.trim()) {
        newErrors.raison_sociale = 'Raison sociale requise pour les entreprises';
      }
      if (!formData.contact_email.trim()) {
        newErrors.contact_email = 'Email de contact requis';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contact_email)) {
        newErrors.contact_email = 'Format d\'email de contact invalide';
      }
    }

    if (formData.role === 'student') {
      if (!formData.telephone || !formData.telephone.trim()) {
        newErrors.telephone = 'Numéro de téléphone requis';
      }
      if (!formData.numero_carte_nationale || !formData.numero_carte_nationale.trim()) {
        newErrors.numero_carte_nationale = 'N° carte nationale requis';
      } else if (!/^[0-9A-Za-z-]{4,50}$/.test(formData.numero_carte_nationale)) {
        newErrors.numero_carte_nationale = 'Format du N° carte nationale invalide';
      }
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.acceptTerms) {
      newErrors.acceptTerms = 'You must accept the terms';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    // keep company contact email in sync with email when appropriate
    if (name === 'email' && formData.role === 'company') {
      setFormData(prev => ({ ...prev, contact_email: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Please fix the errors below');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/register.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: formData.role,
          // include company details when registering a company
          raison_sociale: formData.role === 'company' ? formData.raison_sociale : undefined,
          secteur: formData.role === 'company' ? formData.secteur : undefined,
          localisation: formData.role === 'company' ? formData.localisation : undefined,
          telephone: formData.telephone || undefined,
          contact_email: formData.role === 'company' ? formData.contact_email : undefined
          ,
          // student-specific
          numero_carte_nationale: formData.role === 'student' ? formData.numero_carte_nationale : undefined
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      // Save token and user info
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      toast.success('Registration successful!');
      navigate('/dashboard');
    } catch (error) {
      console.error('Registration error:', error);
      toast.error(error.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const getRoleIcon = (role) => {
    switch(role) {
      case 'student':
        return <GraduationCap className="h-5 w-5" />;
      case 'company':
        return <Building2 className="h-5 w-5" />;
      case 'encadrant':
        return <User className="h-5 w-5" />;
      default:
        return <User className="h-5 w-5" />;
    }
  };

  const getRoleLabel = (role) => {
    switch(role) {
      case 'student':
        return 'Étudiant';
      case 'company':
        return 'Entreprise';
      case 'encadrant':
        return 'Encadrant Pédagogique';
      default:
        return role;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4 py-12">
      <div className="max-w-2xl w-full">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-full mb-4">
            <GraduationCap className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">
            StageConnect<span className="text-blue-600">RSK</span>
          </h1>
          <p className="text-gray-600 mt-2">Créez un compte pour accéder à la plateforme</p>
        </div>

        {/* Registration Form */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Role Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Sélectionnez votre rôle
              </label>
              <div className="grid grid-cols-3 gap-3">
                {['student', 'company', 'encadrant'].map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, role }))}
                    className={`p-4 rounded-lg border-2 transition-all flex flex-col items-center gap-2 ${
                      formData.role === role
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <div className={formData.role === role ? 'text-blue-600' : 'text-gray-400'}>
                      {getRoleIcon(role)}
                    </div>
                    <span className={`text-xs font-medium ${
                      formData.role === role ? 'text-blue-600' : 'text-gray-600'
                    }`}>
                      {getRoleLabel(role)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                  {formData.role === 'company' ? 'Raison Sociale / Nom de l\'entreprise' : 'Nom Complet'}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition ${
                    errors.name ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder={formData.role === 'company' ? 'Ex: Tech Solutions SA' : 'Votre nom'}
                />
              </div>
              {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
            </div>

            {/* Company specific fields */}
            {formData.role === 'company' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Secteur</label>
                  <input
                    type="text"
                    name="secteur"
                    value={formData.secteur}
                    onChange={handleChange}
                    className="w-full p-2 border rounded-lg"
                    placeholder="Ex: Informatique, Marketing"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Localisation</label>
                  <input
                    type="text"
                    name="localisation"
                    value={formData.localisation}
                    onChange={handleChange}
                    className="w-full p-2 border rounded-lg"
                    placeholder="Ville, adresse"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
                  <input
                    type="tel"
                    name="telephone"
                    value={formData.telephone}
                    onChange={handleChange}
                    className="w-full p-2 border rounded-lg"
                    placeholder="+212600000000"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email de contact</label>
                  <input
                    type="email"
                    name="contact_email"
                    value={formData.contact_email}
                    onChange={handleChange}
                    className={`w-full p-2 border rounded-lg ${errors.contact_email ? 'border-red-500' : 'border-gray-300'}`}
                    placeholder="contact@entreprise.com"
                  />
                  {errors.contact_email && <p className="text-sm text-red-600 mt-1">{errors.contact_email}</p>}
                </div>
              </>
            )}

            {/* Student specific fields */}
            {formData.role === 'student' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
                  <input
                    type="tel"
                    name="telephone"
                    value={formData.telephone}
                    onChange={handleChange}
                    className={`w-full p-2 border rounded-lg ${errors.telephone ? 'border-red-500' : 'border-gray-300'}`}
                    placeholder="+212600000000"
                  />
                  {errors.telephone && <p className="text-sm text-red-600 mt-1">{errors.telephone}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">N° Carte Nationale</label>
                  <input
                    type="text"
                    name="numero_carte_nationale"
                    value={formData.numero_carte_nationale}
                    onChange={handleChange}
                    className={`w-full p-2 border rounded-lg ${errors.numero_carte_nationale ? 'border-red-500' : 'border-gray-300'}`}
                    placeholder="Ex: AB123456 "
                  />
                  {errors.numero_carte_nationale && <p className="text-sm text-red-600 mt-1">{errors.numero_carte_nationale}</p>}
                </div>
              </>
            )}

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Adresse Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition ${
                    errors.email ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="vous@exemple.com"
                />
              </div>
              {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mot de Passe
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`w-full pl-10 pr-12 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition ${
                    errors.password ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Minimum 6 caractères"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Confirmer le Mot de Passe
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={`w-full pl-10 pr-12 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition ${
                    errors.confirmPassword ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Confirmez votre mot de passe"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>}
            </div>

            {/* Terms & Conditions */}
            <div className="flex items-start">
              <input
                id="acceptTerms"
                name="acceptTerms"
                type="checkbox"
                checked={formData.acceptTerms}
                onChange={handleChange}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mt-1"
              />
              <label htmlFor="acceptTerms" className="ml-2 block text-sm text-gray-700">
                J'accepte les{' '}
                <a href="#" className="text-blue-600 hover:text-blue-800 font-medium">
                  conditions d'utilisation
                </a>
                {' '}et la{' '}
                <a href="#" className="text-blue-600 hover:text-blue-800 font-medium">
                  politique de confidentialité
                </a>
              </label>
            </div>
            {errors.acceptTerms && <p className="text-sm text-red-600">{errors.acceptTerms}</p>}

            {/* Submit Button */}
            <Button
              type="submit"
              loading={loading}
              fullWidth
              size="large"
            >
              S'inscrire
            </Button>
          </form>

          {/* Divider */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-center text-gray-600">
              Vous avez déjà un compte?{' '}
              <Link 
                to="/login" 
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                Se connecter
              </Link>
            </p>
          </div>

          {/* Quick Links */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Link
              to="/login"
              className="py-2 px-3 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition text-center"
            >
              Page de Connexion
            </Link>
            <Link
              to="/"
              className="py-2 px-3 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition text-center"
            >
              Accueil
            </Link>
          </div>
        </div>

        {/* Info Box */}
        <div className="mt-8 bg-white rounded-xl shadow-sm p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Vous êtes nouveau?</h3>
          <div className="space-y-3 text-sm text-gray-600">
            <p>
              <strong className="text-gray-900">Étudiant:</strong> Accédez aux offres de stage et gérez vos candidatures.
            </p>
            <p>
              <strong className="text-gray-900">Entreprise:</strong> Publiez vos offres et recrutez vos stagiaires.
            </p>
            <p>
              <strong className="text-gray-900">Encadrant:</strong> Validez les stages et évaluez les stagiaires.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;

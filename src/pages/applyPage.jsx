import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Button from '../components/button';

const ApplyPage = () => {
  const { id } = useParams(); // offer id
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [cvFile, setCvFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [user, setUser] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('user');
      if (raw) setUser(JSON.parse(raw));
    } catch (e) {
      // ignore
    }
  }, []);

  const validate = () => {
    const e = {};
    if (!coverLetter.trim()) e.coverLetter = 'Veuillez ajouter une lettre de motivation.';
    if (!cvFile) e.cvFile = "Veuillez joindre votre CV (PDF/DOC/DOCX).";
    else {
      const allowed = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowed.includes(cvFile.type)) e.cvFile = 'Type de fichier non autorisé. Utilisez PDF ou DOC/DOCX.';
      const maxBytes = 5 * 1024 * 1024; // 5MB
      if (cvFile.size > maxBytes) e.cvFile = 'Le fichier est trop volumineux (max 5MB).';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setCvFile(file);
    if (errors.cvFile) setErrors(prev => ({ ...prev, cvFile: '' }));
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) {
      toast.error('Veuillez corriger les erreurs');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const fd = new FormData();
      fd.append('offer_id', id || '');
      fd.append('cover_letter', coverLetter);
      fd.append('cv', cvFile);

      const res = await fetch(`http://localhost:8000/api/candidatures.php?action=postuler`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || 'Erreur lors de la candidature');

      toast.success('Candidature envoyée avec succès');
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Erreur lors de l\'envoi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow p-8">
        <h2 className="text-2xl font-semibold mb-4">Postuler à l'offre {id ? `#${id}` : ''}</h2>

        {user && (
          <div className="mb-4 text-sm text-gray-700">
            Vous postulez en tant que <strong>{user.name}</strong> ({user.email})
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Lettre de motivation</label>
            <textarea
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              rows={6}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none ${errors.coverLetter ? 'border-red-500' : 'border-gray-200'}`}
              placeholder="Présentez-vous et expliquez pourquoi vous postulez à cette offre..."
            />
            {errors.coverLetter && <p className="text-sm text-red-600 mt-1">{errors.coverLetter}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">CV (PDF / DOC / DOCX)</label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,application/msword,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileChange}
              className="w-full"
            />
            {errors.cvFile && <p className="text-sm text-red-600 mt-1">{errors.cvFile}</p>}
          </div>

          <div className="flex items-center justify-end">
            <Button type="submit" loading={loading}>
              Envoyer la candidature
            </Button>
          </div>
        </form>

        <p className="text-xs text-gray-500 mt-4">Taille max du fichier: 5MB. Formats acceptés: PDF, DOC, DOCX.</p>
      </div>
    </div>
  );
};

export default ApplyPage;

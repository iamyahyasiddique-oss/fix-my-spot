import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import * as PhosphorIcons from '@phosphor-icons/react';
import { Navbar } from '../components/Navbar';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { toast } from 'sonner';

export const ReportIssue = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    location: { lat: 19.0760, lng: 72.8777 },
    address: '',
    photos: []
  });
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [imagePreviews, setImagePreviews] = useState([]);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    fetchCategories();
    getUserLocation();
  }, []);

  const fetchCategories = async () => {
    try {
      const { data } = await axios.get(`${BACKEND_URL}/api/categories`);
      setCategories(data);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            location: {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            }
          }));
          reverseGeocode(position.coords.latitude, position.coords.longitude);
        },
        (error) => console.error('Geolocation error:', error)
      );
    }
  };

  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
      );
      const data = await response.json();
      setFormData(prev => ({ ...prev, address: data.display_name }));
    } catch (error) {
      console.error('Geocoding error:', error);
    }
  };

  const LocationMarker = () => {
    useMapEvents({
      click(e) {
        const { lat, lng } = e.latlng;
        setFormData(prev => ({ ...prev, location: { lat, lng } }));
        reverseGeocode(lat, lng);
      },
    });

    return formData.location ? (
      <Marker position={[formData.location.lat, formData.location.lng]} />
    ) : null;
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    
    if (files.length + formData.photos.length > 5) {
      toast.error('Maximum 5 images allowed');
      return;
    }

    files.forEach((file) => {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Each image must be less than 5MB');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result;
        setFormData(prev => ({
          ...prev,
          photos: [...prev.photos, base64]
        }));
        setImagePreviews(prev => [...prev, base64]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index)
    }));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        await transcribeAudio(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setRecording(true);
      toast.info('Recording started...');
    } catch (error) {
      toast.error('Could not access microphone');
      console.error('Recording error:', error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      setRecording(false);
      toast.success('Recording stopped. Transcribing...');
    }
  };

  const transcribeAudio = async (audioBlob) => {
    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'recording.webm');

      const { data } = await axios.post(
        `${BACKEND_URL}/api/voice/transcribe`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          withCredentials: true
        }
      );

      setFormData(prev => ({
        ...prev,
        description: prev.description + ' ' + data.text
      }));
      toast.success('Voice transcribed successfully!');
    } catch (error) {
      toast.error('Transcription failed');
      console.error('Transcription error:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.category) {
      toast.error('Please select a category');
      return;
    }

    setSubmitting(true);

    try {
      await axios.post(
        `${BACKEND_URL}/api/issues`,
        formData,
        { withCredentials: true }
      );

      toast.success('Issue reported successfully! +10 points earned');
      navigate('/citizen/my-issues');
    } catch (error) {
      toast.error('Failed to report issue');
      console.error('Submit error:', error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <Navbar />
      
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="report-issue-page">
        <div className="mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold text-stone-900">{t('reportIssue')}</h1>
          <p className="text-stone-600 mt-1">Help improve your community by reporting civic issues</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white border border-stone-200 rounded-lg p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('title')}</label>
                <input
                  type="text"
                  name="title"
                  required
                  value={formData.title}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-stone-300 rounded-lg focus:ring-2 focus:ring-green-800 focus:border-transparent"
                  placeholder="Brief description of the issue"
                  data-testid="issue-title-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('category')}</label>
                <select
                  name="category"
                  required
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-stone-300 rounded-lg focus:ring-2 focus:ring-green-800 focus:border-transparent"
                  data-testid="category-select"
                >
                  <option value="">{t('selectCategory')}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('description')}</label>
                <textarea
                  name="description"
                  required
                  value={formData.description}
                  onChange={handleChange}
                  rows="4"
                  className="w-full px-4 py-3 border border-stone-300 rounded-lg focus:ring-2 focus:ring-green-800 focus:border-transparent"
                  placeholder="Detailed description of the issue"
                  data-testid="issue-description-input"
                />
              </div>

              <div className="flex items-center space-x-3">
                <button
                  type="button"
                  onClick={recording ? stopRecording : startRecording}
                  className={`flex-1 px-4 py-3 rounded-lg font-medium flex items-center justify-center space-x-2 ${
                    recording
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'bg-green-50 text-green-800 hover:bg-green-100 border border-green-200'
                  } transition-all`}
                  data-testid="voice-record-button"
                >
                  <PhosphorIcons.Microphone size={20} weight={recording ? 'fill' : 'regular'} className={recording ? 'microphone-pulse' : ''} />
                  <span>{recording ? 'Stop Recording' : t('recordVoice')}</span>
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('location')}</label>
                <input
                  type="text"
                  value={formData.address}
                  readOnly
                  className="w-full px-4 py-2 border border-stone-300 rounded-lg bg-stone-50 text-sm"
                  placeholder="Click on the map to select location"
                />
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="flex-1 px-6 py-3 bg-stone-200 text-stone-700 rounded-lg hover:bg-stone-300 font-medium"
                  data-testid="cancel-button"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-6 py-3 bg-green-800 text-white rounded-lg hover:bg-green-900 font-medium disabled:opacity-50"
                  data-testid="submit-issue-button"
                >
                  {submitting ? 'Submitting...' : t('submit')}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-stone-200 rounded-lg overflow-hidden" style={{ height: '600px' }}>
            <MapContainer
              center={[formData.location.lat, formData.location.lng]}
              zoom={13}
              style={{ height: '100%', width: '100%' }}
              data-testid="issue-map"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              <LocationMarker />
            </MapContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

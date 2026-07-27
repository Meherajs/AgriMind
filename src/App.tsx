import { useMemo, useState, useRef, useEffect } from 'react';
import {
  CROP_PROFILES,
  ENVIRONMENT_PRESETS,
  SAMPLE_LEAVES,
  calculateVPD,
  scoreHealth,
  runLeafDiagnosisFromMetadata,
  analyzeImageFile,
  getWateringRecommendation,
} from './utils/agriLogic';
import type {
  CropId,
  CropStage,
  SoilType,
  SensorSnapshot,
  DiagnosisResult,
  SampleLeafPreset,
} from './utils/agriLogic';
import { fetchLiveWeather, getUserLocation } from './utils/weatherApi';
import type { WeatherData } from './utils/weatherApi';
import { UploadWidget } from './cloudinary/UploadWidget';
import type { CloudinaryUploadResult } from './cloudinary/UploadWidget';

import {
  getStoredGemmaConfig,
  saveGemmaConfig,
  diagnoseLeafWithGemma4,
  getGemma4AgronomicAdvisory,
} from './utils/gemmaApi';
import type { GemmaConfig, GemmaAgronomicAdvisory, GemmaProvider } from './utils/gemmaApi';

import './App.css';
import { LandingPage } from './components/LandingPage';

const INITIAL_SENSORS: SensorSnapshot = {
  soilMoisture: 58,
  temperatureC: 25,
  humidity: 62,
  lightLux: 18000,
  ph: 6.4,
};

function App() {
  const [viewMode, setViewMode] = useState<'landing' | 'app'>('landing');

  // Crop & Sensor State
  const [selectedCrop, setSelectedCrop] = useState<CropId>('tomatoes');
  const [soilType, setSoilType] = useState<SoilType>('loamy');
  const [cropStage, setCropStage] = useState<CropStage>('vegetative');
  const [rainChance, setRainChance] = useState(25);
  const [sensors, setSensors] = useState<SensorSnapshot>(INITIAL_SENSORS);

  // Weather State
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [isFetchingWeather, setIsFetchingWeather] = useState(false);
  const [weatherMsg, setWeatherMsg] = useState('');

  // Gemma 4 Config & Advisory State
  const [gemmaConfig, setGemmaConfig] = useState<GemmaConfig>(getStoredGemmaConfig());
  const [isGemmaModalOpen, setIsGemmaModalOpen] = useState(false);
  const [tempApiKey, setTempApiKey] = useState(gemmaConfig.apiKey);
  const [tempProvider, setTempProvider] = useState<GemmaProvider>(gemmaConfig.provider);
  const [tempModel, setTempModel] = useState(gemmaConfig.model);
  const [tempEndpoint, setTempEndpoint] = useState(gemmaConfig.customEndpoint || '');

  const [advisory, setAdvisory] = useState<GemmaAgronomicAdvisory | null>(null);
  const [isFetchingAdvisory, setIsFetchingAdvisory] = useState(false);

  // Diagnosis State
  const [diagnosisMode, setDiagnosisMode] = useState<'sample' | 'upload' | 'cloudinary'>('sample');
  const [selectedSample, setSelectedSample] = useState<SampleLeafPreset | null>(SAMPLE_LEAVES[0]);
  const [customImagePreview, setCustomImagePreview] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(SAMPLE_LEAVES[0].diagnosis);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [activeImageSource, setActiveImageSource] = useState<File | string | null>(SAMPLE_LEAVES[0].thumbnail);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeCropProfile = CROP_PROFILES[selectedCrop];

  // Derived Calculations
  const healthAnalysis = useMemo(
    () => scoreHealth(sensors, selectedCrop),
    [sensors, selectedCrop]
  );

  const vpd = useMemo(
    () => calculateVPD(sensors.temperatureC, sensors.humidity),
    [sensors.temperatureC, sensors.humidity]
  );

  const watering = useMemo(
    () => getWateringRecommendation(sensors, selectedCrop, cropStage, soilType, rainChance),
    [sensors, selectedCrop, cropStage, soilType, rainChance]
  );

  const handleApplyPreset = (presetSensors: SensorSnapshot) => {
    setSensors(presetSensors);
  };

  // Sync temp config whenever modal opens
  const handleOpenGemmaModal = () => {
    setTempApiKey(gemmaConfig.apiKey);
    setTempProvider(gemmaConfig.provider);
    setTempModel(gemmaConfig.model);
    setTempEndpoint(gemmaConfig.customEndpoint || '');
    setIsGemmaModalOpen(true);
  };

  const handleSaveGemmaConfig = () => {
    const updated: GemmaConfig = {
      apiKey: tempApiKey.trim(),
      provider: tempProvider,
      model: tempModel,
      customEndpoint: tempEndpoint.trim(),
    };
    setGemmaConfig(updated);
    saveGemmaConfig(updated);
    setIsGemmaModalOpen(false);
    setUploadMessage('Gemma 4 model configuration saved successfully!');
  };

  // Weather Sync
  const handleFetchLocationWeather = async () => {
    setIsFetchingWeather(true);
    setWeatherMsg('Requesting browser location...');

    try {
      const coords = await getUserLocation();
      setWeatherMsg('Fetching live satellite weather from Open-Meteo...');
      const data = await fetchLiveWeather(coords.lat, coords.lon);
      setWeatherData(data);

      setSensors((prev) => ({
        ...prev,
        temperatureC: data.temperatureC,
        humidity: data.humidity,
      }));
      setRainChance(data.rainChance);
      setWeatherMsg(`Synced! ${data.weatherCondition} (${data.temperatureC}°C, Rain: ${data.rainChance}%)`);
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Failed to fetch location weather.';
      setWeatherMsg(`Location error: ${message}.`);
    } finally {
      setIsFetchingWeather(false);
    }
  };

  const handleFetchGemmaAdvisory = async () => {
    setIsFetchingAdvisory(true);
    try {
      const result = await getGemma4AgronomicAdvisory(
        activeCropProfile,
        sensors,
        cropStage,
        soilType,
        vpd.vpdKpa,
        gemmaConfig
      );
      setAdvisory(result);
    } catch (err) {
      console.error('Failed to fetch Gemma 4 advisory:', err);
    } finally {
      setIsFetchingAdvisory(false);
    }
  };

  // Auto load advisory when sensors or crop changes
  useEffect(() => {
    let isMounted = true;
    const fetchAdvisory = async () => {
      setIsFetchingAdvisory(true);
      try {
        const result = await getGemma4AgronomicAdvisory(
          activeCropProfile,
          sensors,
          cropStage,
          soilType,
          vpd.vpdKpa,
          gemmaConfig
        );
        if (isMounted) setAdvisory(result);
      } catch (err) {
        console.error('Failed to fetch Gemma 4 advisory:', err);
      } finally {
        if (isMounted) setIsFetchingAdvisory(false);
      }
    };
    fetchAdvisory();
    return () => {
      isMounted = false;
    };
  }, [activeCropProfile, sensors, cropStage, soilType, vpd.vpdKpa, gemmaConfig]);

  // Leaf Diagnosis Handlers
  const handleSelectSample = async (sample: SampleLeafPreset) => {
    setSelectedSample(sample);
    setCustomImagePreview(null);
    setActiveImageSource(sample.thumbnail);

    if (gemmaConfig.apiKey) {
      setIsAnalyzing(true);
      setUploadMessage(`Analyzing preset "${sample.name}" with Gemma 4 Vision...`);
      try {
        const gemmaDiag = await diagnoseLeafWithGemma4(sample.thumbnail, activeCropProfile.name, sensors, gemmaConfig);
        setDiagnosis(gemmaDiag);
        setUploadMessage(`Analyzed by Gemma 4 Multimodal Vision! (${gemmaDiag.modelUsed})`);
      } catch (err) {
        console.warn('Gemma vision error, falling back to preset:', err);
        setDiagnosis(sample.diagnosis);
        setUploadMessage(`Loaded preset: ${sample.name} (Local Engine)`);
      } finally {
        setIsAnalyzing(false);
      }
    } else {
      setDiagnosis(sample.diagnosis);
      setUploadMessage(`Loaded preset: ${sample.name}`);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadMessage('⚠️ Please select a valid plant leaf image file.');
      return;
    }

    setIsAnalyzing(true);
    const previewUrl = URL.createObjectURL(file);
    setCustomImagePreview(previewUrl);
    setSelectedSample(null);
    setActiveImageSource(file);

    if (gemmaConfig.apiKey) {
      setUploadMessage('Analyzing foliage image with Gemma 4 Vision...');
      try {
        const gemmaDiag = await diagnoseLeafWithGemma4(file, activeCropProfile.name, sensors, gemmaConfig);
        setDiagnosis(gemmaDiag);
        setUploadMessage(`Gemma 4 Scan Complete! (${gemmaDiag.modelUsed})`);
      } catch (err) {
        console.warn('Gemma 4 vision call failed, falling back to local canvas scanner:', err);
        setUploadMessage('Gemma API unavailable. Running local Canvas pixel scanner...');
        const result = await analyzeImageFile(file);
        setDiagnosis(result);
        setUploadMessage('Scan complete via local Canvas color engine.');
      } finally {
        setIsAnalyzing(false);
      }
    } else {
      setUploadMessage('Scanning leaf canvas color metrics (Local engine)...');
      try {
        const result = await analyzeImageFile(file);
        setDiagnosis(result);
        setUploadMessage('Scan complete! Configure Gemma 4 API Key for Multimodal AI Vision.');
      } catch (err) {
        console.error(err);
        setUploadMessage('Failed to scan image file.');
      } finally {
        setIsAnalyzing(false);
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleCloudinarySuccess = async (result: CloudinaryUploadResult) => {
    if (result.resource_type !== 'image') {
      setUploadMessage('Please upload an image file.');
      return;
    }
    setCustomImagePreview(result.secure_url);
    setSelectedSample(null);
    setActiveImageSource(result.secure_url);

    if (gemmaConfig.apiKey) {
      setIsAnalyzing(true);
      setUploadMessage('Analyzing Cloudinary upload with Gemma 4 Vision...');
      try {
        const gemmaDiag = await diagnoseLeafWithGemma4(result.secure_url, activeCropProfile.name, sensors, gemmaConfig);
        setDiagnosis(gemmaDiag);
        setUploadMessage('Cloudinary image analyzed via Gemma 4 Multimodal Vision!');
      } catch (err) {
        console.warn('Gemma vision failed for Cloudinary img:', err);
        const diag = runLeafDiagnosisFromMetadata(result.public_id, result.format, result.bytes);
        setDiagnosis(diag);
        setUploadMessage('Cloudinary image analyzed (Local metadata rules).');
      } finally {
        setIsAnalyzing(false);
      }
    } else {
      const diag = runLeafDiagnosisFromMetadata(result.public_id, result.format, result.bytes);
      setDiagnosis(diag);
      setUploadMessage('Cloudinary image analyzed successfully!');
    }
  };

  const handleTriggerGemmaVisionRescan = async () => {
    if (!activeImageSource) {
      setUploadMessage('Please select or upload a leaf photo first.');
      return;
    }
    if (!gemmaConfig.apiKey && gemmaConfig.provider !== 'ollama_local') {
      setIsGemmaModalOpen(true);
      setUploadMessage('Please enter your Gemma 4 API key to run multimodal AI vision.');
      return;
    }

    setIsAnalyzing(true);
    setUploadMessage('Running Gemma 4 Multimodal Vision inference...');
    try {
      const result = await diagnoseLeafWithGemma4(activeImageSource, activeCropProfile.name, sensors, gemmaConfig);
      setDiagnosis(result);
      setUploadMessage(`Gemma 4 Diagnosis Complete! (${result.modelUsed})`);
    } catch (err) {
      console.error(err);
      setUploadMessage('Gemma 4 Vision scan failed. Check your API key or network connection.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return '#10b981';
    if (score >= 70) return '#84cc16';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  if (viewMode === 'landing') {
    return <LandingPage onOpenApp={() => setViewMode('app')} />;
  }

  return (
    <div className="agri-app">
      {/* Header / Hero Banner */}
      <header className="agri-hero">
        <div className="hero-content">
          <div className="brand">
            <span className="brand-icon">🌱</span>
            <div>
              <h1>Harvest / EcoGrow AI Engine</h1>
              <p className="brand-tagline">Agronomic Intelligence & Smart Micro-Farming Platform</p>
            </div>
            <button
              onClick={() => setViewMode('landing')}
              style={{
                marginLeft: 'auto',
                padding: '8px 18px',
                borderRadius: '9999px',
                border: '1px solid rgba(255,255,255,0.3)',
                background: 'rgba(255,255,255,0.15)',
                color: '#FFFFFF',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.875rem',
                backdropFilter: 'blur(8px)'
              }}
            >
              ← Back to Harvest Landing Page
            </button>
          </div>

          <div className="hero-stats">
            {weatherData && (
              <div className="stat-badge live-weather-badge">
                <span className="label">Live Weather</span>
                <span className="val">{weatherData.weatherCondition}</span>
              </div>
            )}
            <div className="stat-badge">
              <span className="label">Active Crop</span>
              <span className="val">{activeCropProfile.icon} {activeCropProfile.name}</span>
            </div>
            <div className="stat-badge">
              <span className="label">VPD Transpiration</span>
              <span className={`val vpd-pill ${vpd.status}`}>{vpd.vpdKpa} kPa</span>
            </div>

            {/* Gemma 4 Model Badge */}
            <div className="stat-badge gemma-model-badge" onClick={handleOpenGemmaModal} style={{ cursor: 'pointer' }}>
              <span className="label">Core Model</span>
              <span className="val gemma-pill">
                🤖 Gemma 4 {gemmaConfig.apiKey ? 'Connected' : '(Setup API Key)'}
              </span>
            </div>

            <div className="stat-badge">
              <span className="label">Health Score</span>
              <span className="val score" style={{ color: getScoreColor(healthAnalysis.score) }}>
                {healthAnalysis.score} / 100
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Gemma 4 Settings Modal */}
      {isGemmaModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-card">
            <div className="modal-header">
              <h2>🤖 Gemma 4 Core Model Settings</h2>
              <button type="button" className="modal-close" onClick={() => setIsGemmaModalOpen(false)}>×</button>
            </div>
            <p className="modal-desc">
              Configure your API Key and provider to enable Gemma 4 for Leaf Computer Vision Diagnosis and Real-Time Agronomic Advisory.
            </p>

            <div className="modal-body">
              <div className="form-group">
                <label className="input-label">AI Provider</label>
                <select
                  className="custom-select"
                  value={tempProvider}
                  onChange={(e) => setTempProvider(e.target.value as GemmaProvider)}
                >
                  <option value="google_ai_studio">Google AI Studio (Recommended)</option>
                  <option value="openrouter">OpenRouter API</option>
                  <option value="groq">Groq Cloud API</option>
                  <option value="huggingface">Hugging Face Inference</option>
                  <option value="ollama_local">Ollama (Local Offline Gemma 4)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="input-label">
                  Gemma 4 API Key
                  {tempProvider === 'google_ai_studio' && (
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="key-link"
                    >
                      (Get Google AI Studio Key)
                    </a>
                  )}
                </label>
                <input
                  type="password"
                  className="text-input"
                  placeholder="Paste your Gemma 4 API Key here..."
                  value={tempApiKey}
                  onChange={(e) => setTempApiKey(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="input-label">Model Target</label>
                <select
                  className="custom-select"
                  value={tempModel}
                  onChange={(e) => setTempModel(e.target.value)}
                >
                  <option value="gemma-4-27b-it">Gemma 4 27B Multimodal (gemma-4-27b-it)</option>
                  <option value="gemma-4-9b-it">Gemma 4 9B Lightweight (gemma-4-9b-it)</option>
                  <option value="gemma-4-31b-it">Gemma 4 31B Enterprise (gemma-4-31b-it)</option>
                  <option value="gemma-4-vision">Gemma 4 Vision Studio</option>
                </select>
              </div>

              {tempProvider !== 'google_ai_studio' && (
                <div className="form-group">
                  <label className="input-label">Custom API Endpoint (Optional)</label>
                  <input
                    type="text"
                    className="text-input"
                    placeholder="https://your-custom-endpoint/v1/chat/completions"
                    value={tempEndpoint}
                    onChange={(e) => setTempEndpoint(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="secondary-btn" onClick={() => setIsGemmaModalOpen(false)}>
                Cancel
              </button>
              <button type="button" className="primary-btn" onClick={handleSaveGemmaConfig}>
                Save Gemma 4 Settings
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="agri-dashboard">
        {/* Live Satellite Weather Integration Bar */}
        <div className="weather-sync-banner">
          <div className="weather-sync-info">
            <span className="weather-icon">🛰️</span>
            <div>
              <strong>Live Open-Meteo Satellite Weather Integration</strong>
              <p>{weatherMsg || 'Sync local temperature, air humidity, and rain forecast directly from real GPS weather telemetry.'}</p>
            </div>
          </div>
          <button
            type="button"
            className="weather-sync-btn"
            onClick={handleFetchLocationWeather}
            disabled={isFetchingWeather}
          >
            {isFetchingWeather ? '⏳ Syncing Weather...' : '📡 Sync Live Local Weather'}
          </button>
        </div>

        {/* Section 1: Crop Profile & Presets */}
        <section className="agri-card glass-card">
          <div className="card-header">
            <div>
              <h2>1. Crop Profile & Environment Presets</h2>
              <p className="section-desc">Select your target crop and quick-simulate field environmental conditions.</p>
            </div>
          </div>

          <div className="controls-row">
            {/* Crop Selector */}
            <div className="selector-group">
              <label htmlFor="crop-select-pills" className="input-label">Select Crop Type</label>
              <div id="crop-select-pills" className="crop-pills">
                {(Object.keys(CROP_PROFILES) as CropId[]).map((key) => {
                  const crop = CROP_PROFILES[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`crop-btn ${selectedCrop === key ? 'active' : ''}`}
                      onClick={() => setSelectedCrop(key)}
                    >
                      <span className="crop-icon">{crop.icon}</span>
                      <span className="crop-name">{crop.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Soil Type Selector */}
            <div className="selector-group">
              <label htmlFor="soil-type-select" className="input-label">Soil Texture</label>
              <select
                id="soil-type-select"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value as SoilType)}
                className="custom-select"
              >
                <option value="loamy">Loamy (Ideal Retention & Drainage)</option>
                <option value="sandy">Sandy (Fast Draining / High Frequency)</option>
                <option value="clay">Clay (High Water Holding / Waterlogging Risk)</option>
              </select>
            </div>
          </div>

          {/* Environment Presets */}
          <div className="preset-bar">
            <span className="preset-label">Microclimate Presets:</span>
            <div className="preset-buttons">
              {ENVIRONMENT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="preset-btn"
                  onClick={() => handleApplyPreset(preset.sensors)}
                >
                  <span>{preset.icon}</span> {preset.name}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Sensor Controls & Microclimate Telemetry */}
        <section className="agri-card glass-card">
          <div className="card-header">
            <div>
              <h2>2. Microclimate Telemetry & Health Diagnostics</h2>
              <p className="section-desc">Adjust field sensor inputs to evaluate real-time plant transpiration & VPD stress.</p>
            </div>
            <div className="crop-badge-summary">
              Target: <strong>{activeCropProfile.name}</strong>
            </div>
          </div>

          <div className="sensors-layout">
            {/* Left Column: Health Score Ring */}
            <div className="health-score-card">
              <div className="gauge-container">
                <svg className="gauge-svg" viewBox="0 0 120 120">
                  <circle className="gauge-bg" cx="60" cy="60" r="50" />
                  <circle
                    className="gauge-progress"
                    cx="60"
                    cy="60"
                    r="50"
                    style={{
                      strokeDasharray: 314,
                      strokeDashoffset: 314 - (314 * healthAnalysis.score) / 100,
                      stroke: getScoreColor(healthAnalysis.score),
                    }}
                  />
                </svg>
                <div className="gauge-text">
                  <span className="score-num" style={{ color: getScoreColor(healthAnalysis.score) }}>
                    {healthAnalysis.score}
                  </span>
                  <span className="score-label">/ 100</span>
                </div>
              </div>
              <p className="health-summary-text">{healthAnalysis.summary}</p>
            </div>

            {/* Right Column: Sensor Sliders */}
            <div className="sensors-grid">
              {/* Soil Moisture */}
              <div className="sensor-control-card">
                <div className="sensor-title-row">
                  <span>💧 Soil Moisture</span>
                  <strong className="sensor-val">{sensors.soilMoisture}%</strong>
                </div>
                <input
                  type="range"
                  min={10}
                  max={95}
                  value={sensors.soilMoisture}
                  onChange={(e) => setSensors((prev) => ({ ...prev, soilMoisture: Number(e.target.value) }))}
                  className="slider-input moisture-slider"
                />
                <div className="slider-range-labels">
                  <span>10% Dry</span>
                  <span>Ideal: {activeCropProfile.idealMoisture.min}-{activeCropProfile.idealMoisture.max}%</span>
                  <span>95% Wet</span>
                </div>
              </div>

              {/* Temperature */}
              <div className="sensor-control-card">
                <div className="sensor-title-row">
                  <span>🌡️ Air Temperature</span>
                  <strong className="sensor-val">{sensors.temperatureC}°C</strong>
                </div>
                <input
                  type="range"
                  min={10}
                  max={45}
                  value={sensors.temperatureC}
                  onChange={(e) => setSensors((prev) => ({ ...prev, temperatureC: Number(e.target.value) }))}
                  className="slider-input temp-slider"
                />
                <div className="slider-range-labels">
                  <span>10°C Cold</span>
                  <span>Ideal: {activeCropProfile.idealTemp.min}-{activeCropProfile.idealTemp.max}°C</span>
                  <span>45°C Hot</span>
                </div>
              </div>

              {/* Relative Humidity */}
              <div className="sensor-control-card">
                <div className="sensor-title-row">
                  <span>💨 Relative Humidity</span>
                  <strong className="sensor-val">{sensors.humidity}%</strong>
                </div>
                <input
                  type="range"
                  min={20}
                  max={98}
                  value={sensors.humidity}
                  onChange={(e) => setSensors((prev) => ({ ...prev, humidity: Number(e.target.value) }))}
                  className="slider-input humidity-slider"
                />
                <div className="slider-range-labels">
                  <span>20% Arid</span>
                  <span>Target VPD: 0.4–1.2 kPa</span>
                  <span>98% Damp</span>
                </div>
              </div>

              {/* Light Lux */}
              <div className="sensor-control-card">
                <div className="sensor-title-row">
                  <span>☀️ Sunlight Intensity</span>
                  <strong className="sensor-val">{sensors.lightLux.toLocaleString()} lux</strong>
                </div>
                <input
                  type="range"
                  min={1000}
                  max={35000}
                  step={500}
                  value={sensors.lightLux}
                  onChange={(e) => setSensors((prev) => ({ ...prev, lightLux: Number(e.target.value) }))}
                  className="slider-input light-slider"
                />
                <div className="slider-range-labels">
                  <span>1k Shade</span>
                  <span>Ideal: &gt;{(activeCropProfile.idealLux.min / 1000).toFixed(0)}k</span>
                  <span>35k Bright</span>
                </div>
              </div>

              {/* Soil pH */}
              <div className="sensor-control-card full-width">
                <div className="sensor-title-row">
                  <span>🧪 Soil pH Balance</span>
                  <strong className="sensor-val">{sensors.ph.toFixed(1)} pH</strong>
                </div>
                <input
                  type="range"
                  min={4.5}
                  max={8.5}
                  step={0.1}
                  value={sensors.ph}
                  onChange={(e) => setSensors((prev) => ({ ...prev, ph: Number(e.target.value) }))}
                  className="slider-input ph-slider"
                />
                <div className="slider-range-labels">
                  <span>4.5 Acidic</span>
                  <span>Ideal: {activeCropProfile.idealPh.min}-{activeCropProfile.idealPh.max}</span>
                  <span>8.5 Alkaline</span>
                </div>
              </div>
            </div>
          </div>

          {/* VPD & Risk Warning Alerts */}
          <div className="vpd-alert-box">
            <div className="vpd-header">
              <span className="vpd-icon">📊</span>
              <div>
                <strong>Vapor Pressure Deficit (VPD): {vpd.vpdKpa} kPa</strong>
                <p>{vpd.description}</p>
              </div>
            </div>
          </div>

          {/* Microclimate Penalties & Risks */}
          {healthAnalysis.penalties.length > 0 && (
            <div className="penalties-list">
              <h4>Active Microclimate Warnings:</h4>
              <ul>
                {healthAnalysis.penalties.map((pen, idx) => (
                  <li key={idx} className={`penalty-item ${pen.severity}`}>
                    <span className="severity-dot"></span>
                    <span>{pen.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Section: Gemma 4 AI Agronomic Advisory */}
        <section className="agri-card glass-card gemma-advisory-card">
          <div className="card-header">
            <div>
              <h2>🤖 Gemma 4 Core AI Agronomic Advisory Engine</h2>
              <p className="section-desc">
                Live AI-synthesized microclimate recommendations powered by Google's Gemma 4.
              </p>
            </div>
            <button
              type="button"
              className="weather-sync-btn gemma-refresh-btn"
              onClick={handleFetchGemmaAdvisory}
              disabled={isFetchingAdvisory}
            >
              {isFetchingAdvisory ? '⏳ Synthesizing...' : '⚡ Refresh Gemma 4 Insights'}
            </button>
          </div>

          {advisory ? (
            <div className="advisory-content">
              <div className="advisory-top-bar">
                <div className="advisory-summary-box">
                  <span className="gemma-ai-icon">✨</span>
                  <p>{advisory.summary}</p>
                </div>
                <div className={`risk-badge risk-${advisory.climateRiskLevel.toLowerCase()}`}>
                  Risk Level: <strong>{advisory.climateRiskLevel}</strong>
                </div>
              </div>

              <div className="advisory-grid">
                <div className="advisory-column">
                  <h4>💡 Gemma 4 Key Agronomic Insights</h4>
                  <ul>
                    {advisory.keyInsights.map((insight, i) => (
                      <li key={i}>{insight}</li>
                    ))}
                  </ul>
                </div>

                <div className="advisory-column">
                  <h4>📋 Recommended Action Items</h4>
                  <ul>
                    {advisory.recommendedActions.map((action, i) => (
                      <li key={i}>{action}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="advisory-footer">
                <span>Model attribution: <strong>{advisory.gemmaModelUsed}</strong></span>
                <span>Last updated: {advisory.timestamp}</span>
              </div>
            </div>
          ) : (
            <div className="advisory-placeholder">
              <p>Click "Refresh Gemma 4 Insights" to generate AI microclimate advisories.</p>
            </div>
          )}
        </section>

        {/* Section 3: Computer Vision & Leaf Diagnosis */}
        <section className="agri-card glass-card">
          <div className="card-header">
            <div>
              <h2>3. Leaf Disease & Gemma 4 Computer Vision Studio</h2>
              <p className="section-desc">
                Scan plant foliage images to diagnose fungal leaf spots, chlorosis, or pest bites with Gemma 4 Vision.
              </p>
            </div>

            {/* Mode Toggle */}
            <div className="mode-toggle-group">
              <button
                type="button"
                className={`mode-btn ${diagnosisMode === 'sample' ? 'active' : ''}`}
                onClick={() => setDiagnosisMode('sample')}
              >
                Sample Presets
              </button>
              <button
                type="button"
                className={`mode-btn ${diagnosisMode === 'upload' ? 'active' : ''}`}
                onClick={() => setDiagnosisMode('upload')}
              >
                Upload / Drag & Drop
              </button>
              <button
                type="button"
                className={`mode-btn ${diagnosisMode === 'cloudinary' ? 'active' : ''}`}
                onClick={() => setDiagnosisMode('cloudinary')}
              >
                Cloudinary
              </button>
            </div>
          </div>

          {/* Mode 1: Sample Leaf Presets */}
          {diagnosisMode === 'sample' && (
            <div className="samples-grid">
              {SAMPLE_LEAVES.map((sample) => (
                <div
                  key={sample.id}
                  className={`sample-card ${selectedSample?.id === sample.id ? 'active' : ''}`}
                  onClick={() => handleSelectSample(sample)}
                >
                  <img src={sample.thumbnail} alt={sample.name} className="sample-img" />
                  <div className="sample-details">
                    <span className="sample-tag" style={{ backgroundColor: sample.badgeColor }}>
                      {sample.tag}
                    </span>
                    <h3>{sample.name}</h3>
                    <p className="sample-crop">{sample.cropName}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Mode 2: Drag & Drop File Upload */}
          {diagnosisMode === 'upload' && (
            <div
              className="dropzone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                style={{ display: 'none' }}
              />
              <div className="dropzone-content">
                <span className="drop-icon">📷</span>
                <h3>Drag & Drop Leaf Photo Here</h3>
                <p>or click to browse local files from your device</p>
                <span className="subtext">Gemma 4 Multimodal Vision & Canvas engine scan chlorophyll & spot ratios</span>
              </div>
            </div>
          )}

          {/* Mode 3: Cloudinary Upload Widget */}
          {diagnosisMode === 'cloudinary' && (
            <div className="cloudinary-widget-box">
              <UploadWidget
                onUploadSuccess={handleCloudinarySuccess}
                onUploadError={(err) => setUploadMessage(`Cloudinary error: ${err.message}`)}
                buttonText="Launch Cloudinary Camera / Upload"
              />
            </div>
          )}

          {/* Status / Analyzing indicator */}
          {uploadMessage && <div className="status-banner">{isAnalyzing ? '⏳ ' : 'ℹ️ '}{uploadMessage}</div>}

          {/* Diagnosis Results Display */}
          {diagnosis && (
            <div className="diagnosis-result-card">
              <div className="diagnosis-header-row">
                <div className="preview-box">
                  {selectedSample ? (
                    <img src={selectedSample.thumbnail} alt="Leaf Preview" />
                  ) : customImagePreview ? (
                    <img src={customImagePreview} alt="Leaf Preview" />
                  ) : (
                    <div className="placeholder-img">🌱</div>
                  )}
                </div>

                <div className="diagnosis-title-block">
                  <div className="badge-group">
                    <span className={`urgency-badge ${diagnosis.urgency}`}>
                      Urgency: {diagnosis.urgency.toUpperCase()}
                    </span>
                    <span className="category-badge">{diagnosis.category.toUpperCase()}</span>
                    {diagnosis.gemmaPowered ? (
                      <span className="gemma-vision-pill">🤖 Gemma 4 Vision</span>
                    ) : (
                      <button
                        type="button"
                        className="run-gemma-vision-btn"
                        onClick={handleTriggerGemmaVisionRescan}
                      >
                        ⚡ Scan with Gemma 4 Vision
                      </button>
                    )}
                  </div>
                  <h3>{diagnosis.label}</h3>
                  <p className="confidence-text">
                    Diagnosis Confidence: <strong>{diagnosis.confidence}%</strong>
                    {diagnosis.modelUsed && <span> • ({diagnosis.modelUsed})</span>}
                  </p>
                  <p className="diagnosis-desc">{diagnosis.description}</p>
                </div>
              </div>

              <div className="diagnosis-actions">
                <h4>Recommended Prescriptive Actions:</h4>
                <ul>
                  {diagnosis.actions.map((act, i) => (
                    <li key={i}>{act}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>

        {/* Section 4: Watering & Irrigation Optimization */}
        <section className="agri-card glass-card">
          <div className="card-header">
            <div>
              <h2>4. Micro-Irrigation & Soil Treatment Engine</h2>
              <p className="section-desc">Calculates precise water volume per zone considering crop growth stage, soil texture, and rain probability.</p>
            </div>
          </div>

          <div className="irrigation-inputs-grid">
            <div className="input-group">
              <label htmlFor="crop-stage-select" className="input-label">Crop Growth Stage</label>
              <select
                id="crop-stage-select"
                value={cropStage}
                onChange={(e) => setCropStage(e.target.value as CropStage)}
                className="custom-select"
              >
                <option value="seedling">Seedling (Young Sprouts)</option>
                <option value="vegetative">Vegetative (Leaf & Stem Expansion)</option>
                <option value="flowering">Flowering (Budding Stage)</option>
                <option value="fruiting">Fruiting / Pod Set (Peak Demand)</option>
                <option value="harvest">Ripening / Pre-Harvest</option>
              </select>
            </div>

            <div className="input-group">
              <div className="input-label-row">
                <label htmlFor="rain-chance-input" className="input-label">Rain Forecast Probability</label>
                <strong>{rainChance}%</strong>
              </div>
              <input
                id="rain-chance-input"
                type="range"
                min={0}
                max={100}
                value={rainChance}
                onChange={(e) => setRainChance(Number(e.target.value))}
                className="slider-input rain-slider"
              />
            </div>
          </div>

          {/* Irrigation Plan Output Box */}
          <div className={`watering-decision-box ${watering.urgency}`}>
            <div className="decision-header">
              <div className="decision-badge">
                <span className="decision-title">{watering.decision}</span>
              </div>
              <div className="water-amount">
                <span className="amount-num">{watering.amountLiters} L</span>
                <span className="amount-unit">per garden bed/zone</span>
              </div>
            </div>

            <p className="watering-note">{watering.note}</p>

            <div className="irrigation-meta">
              <div>
                <strong>Recommended Method:</strong> {watering.method}
              </div>
              <div>
                <strong>Timing Window:</strong> {watering.schedule}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="agri-footer">
        <p>EcoGrow Micro-Farming Platform &copy; 2026 — Core Intelligence Powered by Gemma 4</p>
      </footer>
    </div>
  );
}

export default App;

import { useMemo, useState, useRef } from 'react';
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
import './App.css';

const INITIAL_SENSORS: SensorSnapshot = {
  soilMoisture: 58,
  temperatureC: 25,
  humidity: 62,
  lightLux: 18000,
  ph: 6.4,
};

function App() {
  // State
  const [selectedCrop, setSelectedCrop] = useState<CropId>('tomatoes');
  const [soilType, setSoilType] = useState<SoilType>('loamy');
  const [cropStage, setCropStage] = useState<CropStage>('vegetative');
  const [rainChance, setRainChance] = useState(25);
  const [sensors, setSensors] = useState<SensorSnapshot>(INITIAL_SENSORS);

  // Weather state
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [isFetchingWeather, setIsFetchingWeather] = useState(false);
  const [weatherMsg, setWeatherMsg] = useState('');

  // Diagnosis State
  const [diagnosisMode, setDiagnosisMode] = useState<'sample' | 'upload' | 'cloudinary'>('sample');
  const [selectedSample, setSelectedSample] = useState<SampleLeafPreset | null>(SAMPLE_LEAVES[0]);
  const [customImagePreview, setCustomImagePreview] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(SAMPLE_LEAVES[0].diagnosis);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeCropProfile = CROP_PROFILES[selectedCrop];

  // Calculated values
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

  // Handlers
  const handleApplyPreset = (presetSensors: SensorSnapshot) => {
    setSensors(presetSensors);
  };

  const handleFetchLocationWeather = async () => {
    setIsFetchingWeather(true);
    setWeatherMsg('Requesting browser location...');

    try {
      const coords = await getUserLocation();
      setWeatherMsg('Fetching live satellite weather from Open-Meteo...');
      const data = await fetchLiveWeather(coords.lat, coords.lon);
      setWeatherData(data);

      // Auto sync sensors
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

  const handleSelectSample = (sample: SampleLeafPreset) => {
    setSelectedSample(sample);
    setCustomImagePreview(null);
    setDiagnosis(sample.diagnosis);
    setUploadMessage(`Loaded preset: ${sample.name}`);
  };

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadMessage('⚠️ Please select a valid plant leaf image file.');
      return;
    }

    setIsAnalyzing(true);
    setUploadMessage('Scanning leaf canvas color metrics...');

    const previewUrl = URL.createObjectURL(file);
    setCustomImagePreview(previewUrl);
    setSelectedSample(null);

    try {
      const result = await analyzeImageFile(file);
      setDiagnosis(result);
      setUploadMessage('Scan complete! Diagnosis generated from canvas analysis.');
    } catch (err) {
      console.error(err);
      setUploadMessage('Failed to scan image file.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleCloudinarySuccess = (result: CloudinaryUploadResult) => {
    if (result.resource_type !== 'image') {
      setUploadMessage('Please upload an image file.');
      return;
    }
    setCustomImagePreview(result.secure_url);
    setSelectedSample(null);
    const diag = runLeafDiagnosisFromMetadata(result.public_id, result.format, result.bytes);
    setDiagnosis(diag);
    setUploadMessage('Cloudinary image analyzed successfully!');
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return '#10b981';
    if (score >= 70) return '#84cc16';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className="agri-app">
      {/* Header / Hero Banner */}
      <header className="agri-hero">
        <div className="hero-content">
          <div className="brand">
            <span className="brand-icon">🌱</span>
            <div>
              <h1>AgriMind</h1>
              <p className="brand-tagline">Agronomic Intelligence & Smart Micro-Farming System</p>
            </div>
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
            <div className="stat-badge">
              <span className="label">Health Score</span>
              <span className="val score" style={{ color: getScoreColor(healthAnalysis.score) }}>
                {healthAnalysis.score} / 100
              </span>
            </div>
          </div>
        </div>
      </header>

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

            {/* Soil Type */}
            <div className="selector-group soil-group">
              <label htmlFor="soil-type-select" className="input-label">Soil Texture</label>
              <select
                id="soil-type-select"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value as SoilType)}
                className="custom-select"
              >
                <option value="loamy">Loamy Soil (Ideal Retention)</option>
                <option value="sandy">Sandy Soil (Fast Draining)</option>
                <option value="clay">Clay Soil (Heavy Water Retention)</option>
              </select>
            </div>
          </div>

          {/* Active Crop Targets Banner */}
          <div className="crop-info-banner">
            <p><strong>{activeCropProfile.name} Requirements:</strong> {activeCropProfile.description}</p>
            <div className="target-ranges">
              <span>💧 Moisture: {activeCropProfile.idealMoisture.min}–{activeCropProfile.idealMoisture.max}%</span>
              <span>🌡️ Temp: {activeCropProfile.idealTemp.min}–{activeCropProfile.idealTemp.max}°C</span>
              <span>🧪 pH: {activeCropProfile.idealPh.min}–{activeCropProfile.idealPh.max}</span>
              <span>☀️ Light: {(activeCropProfile.idealLux.min / 1000).toFixed(0)}k+ lux</span>
            </div>
          </div>

          {/* Quick Environment Presets */}
          <div className="presets-wrapper">
            <span className="presets-title">Simulate Environment Scenarios:</span>
            <div className="presets-grid">
              {ENVIRONMENT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="preset-chip"
                  onClick={() => handleApplyPreset(preset.sensors)}
                >
                  <span>{preset.icon}</span>
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Live Farm Sensors & Health Score */}
        <section className="agri-card glass-card">
          <div className="card-header">
            <div>
              <h2>2. Microclimate Sensors & Health Score</h2>
              <p className="section-desc">Adjust sliders to model real-time soil, atmospheric, and light metrics.</p>
            </div>
          </div>

          <div className="sensor-dashboard-layout">
            {/* SVG Health Score Circle */}
            <div className="health-score-gauge">
              <div className="gauge-circle">
                <svg viewBox="0 0 100 100" className="gauge-svg">
                  <circle cx="50" cy="50" r="42" stroke="rgba(255,255,255,0.1)" strokeWidth="9" fill="none" />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke={getScoreColor(healthAnalysis.score)}
                    strokeWidth="9"
                    fill="none"
                    strokeDasharray="264"
                    strokeDashoffset={264 - (264 * healthAnalysis.score) / 100}
                    strokeLinecap="round"
                    className="gauge-progress"
                  />
                </svg>
                <div className="gauge-content">
                  <span className="gauge-number">{healthAnalysis.score}</span>
                  <span className="gauge-label">Score</span>
                </div>
              </div>
              <p className="gauge-summary">{healthAnalysis.summary}</p>
            </div>

            {/* Sensor Sliders */}
            <div className="sensors-sliders-grid">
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
                  <span>Target: {activeCropProfile.idealMoisture.min}-{activeCropProfile.idealMoisture.max}%</span>
                  <span>95% Wet</span>
                </div>
              </div>

              {/* Temperature */}
              <div className="sensor-control-card">
                <div className="sensor-title-row">
                  <span>🌡️ Temperature</span>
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
                  <span>10°C Cool</span>
                  <span>Target: {activeCropProfile.idealTemp.min}-{activeCropProfile.idealTemp.max}°C</span>
                  <span>45°C Hot</span>
                </div>
              </div>

              {/* Humidity */}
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
                  <span>20% Low RH</span>
                  <span>VPD: {vpd.vpdKpa} kPa</span>
                  <span>98% High RH</span>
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

        {/* Section 3: Computer Vision & Leaf Diagnosis */}
        <section className="agri-card glass-card">
          <div className="card-header">
            <div>
              <h2>3. Leaf Disease & Computer Vision Studio</h2>
              <p className="section-desc">Scan plant foliage images to diagnose fungal leaf spots, nutrient chlorosis, or pest bites.</p>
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
                <span className="subtext">Canvas color engine analyzes chlorophyll & spot ratios</span>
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
                  </div>
                  <h3>{diagnosis.label}</h3>
                  <p className="confidence-text">
                    Diagnosis Confidence: <strong>{diagnosis.confidence}%</strong>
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
        <p>AgriMind Micro-Farming Platform &copy; 2026 — Designed for Precision Agriculture & Agronomic Sustainability</p>
      </footer>
    </div>
  );
}

export default App;

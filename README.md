# 🌱 EcoGrow — Smart Micro-Farming & Agronomic Intelligence Platform

[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Gemma 4](https://img.shields.io/badge/Core_AI-Gemma_4-a855f7?logo=google&logoColor=white)](https://aistudio.google.com)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Supported-3448C5?logo=cloudinary&logoColor=white)](https://cloudinary.com)

**EcoGrow** is a precision micro-farming assistant powered by **Gemma 4** core AI, designed to help urban growers, greenhouse managers, and smallholder farmers optimize crop yield, monitor microclimate conditions, diagnose leaf plant diseases via multimodal vision, and calculate precise drip irrigation requirements.

---

## ✨ Features

### 🤖 1. Gemma 4 Core AI Engine & Multimodal Vision
- **Gemma 4 Multimodal Pathology**: Direct vision inference using Gemma 4 models (`gemma-4-27b-it`, `gemma-4-9b-it`, `gemma-4-vision`) to inspect uploaded foliage photos for pathogen lesions, chlorosis, and pest bites.
- **Gemma 4 Agronomic Advisory**: Real-time AI microclimate advisories synthesized directly from live sensor readings (soil moisture, temperature, humidity, VPD, soil pH).
- **Flexible Provider Options**: Works with Google AI Studio, Groq, OpenRouter, Hugging Face, or local offline Ollama instances with automatic fallback to local agronomic engines.

### 🌾 2. Multi-Crop Agronomic Engine
- **Crop Profiles**: Built-in target ranges for **Tomatoes** 🍅, **Lettuce/Greens** 🥬, **Strawberries** 🍓, **Sweet Corn** 🌽, and **Rice/Paddy** 🌾.
- **Soil Textures**: Custom drainage factors for **Loamy**, **Sandy**, and **Clay** soils.
- **Environment Simulation Presets**: Quick-trigger microclimate scenarios including *Optimal Greenhouse*, *Drought & Heatwave*, *High Humidity / Mold Risk*, and *Acidic Soil Stress*.

### 📊 3. VPD & Microclimate Sensor Analytics
- **Vapor Pressure Deficit (VPD)**: Real-time physical VPD monitoring (in kPa) to identify plant transpiration stress ($VP_{sat} - VP_{act}$).
- **SVG Circular Health Score Ring**: Animated 0–100 farm health score with dynamic color thresholds (Emerald, Lime, Amber, Crimson).
- **Interactive Sensors**: Real-time sliders for Soil Moisture (%), Temperature (°C), Relative Humidity (%), Solar Light (lux), and Soil pH.

### 📡 4. Live Satellite Weather Telemetry (Open-Meteo)
- **One-Click Weather Sync**: Connects to browser Geolocation and fetches real-time temperature, humidity, and rain forecasts directly from satellite API telemetry.

### 📸 5. Leaf Pathology & Computer Vision Studio
- **Gemma 4 & HTML Canvas Dual Engine**: High-accuracy multimodal LLM visual inspection supported by canvas pixel color metrics.
- **Sample Leaf Presets**: Instant diagnostic testing with pre-packaged plant leaf samples (*Healthy Tomato*, *Fungal Blight*, *Nitrogen Chlorosis*, *Pest Attack*).
- **Cloudinary Integration**: Supports direct camera captures and cloud-backed media uploads.

### 💧 6. Precision Irrigation & Soil Treatment Planner
- **Growth Stage Adaptability**: Dynamic adjustment for *Seedling*, *Vegetative*, *Flowering*, *Fruiting*, and *Pre-Harvest*.
- **Rain Forecasting**: Adjusts water volume based on rain probability to prevent overwatering and root hypoxia.
- **Actionable Guidance**: Recommends exact water volume (Liters/zone), optimal timing windows, and application methods.

---

## ⚙️ Setting Up Gemma 4

EcoGrow uses **Gemma 4** as its core AI model. You can configure Gemma 4 in two easy ways:

### Method A: UI Settings Header (Recommended)
1. Open the app and click the **🤖 Gemma 4 (Setup API Key)** button in the top header.
2. Select your provider (e.g. **Google AI Studio**).
3. Paste your Gemma 4 API Key (get one for free at [Google AI Studio](https://aistudio.google.com/app/apikey)).
4. Click **Save Gemma 4 Settings**.

### Method B: Environment Variables (`.env`)
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Add your Gemma 4 key:
   ```env
   VITE_GEMMA_API_KEY=your_gemma_4_api_key_here
   VITE_GEMMA_PROVIDER=google_ai_studio
   VITE_GEMMA_MODEL=gemma-4-27b-it
   ```

---

## 🚀 Quick Start

```bash
git clone https://github.com/Meherajs/EcoGrow.git
cd EcoGrow
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

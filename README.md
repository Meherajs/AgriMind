# 🌱 EcoGrow — Smart Micro-Farming & Agronomic Intelligence Platform

[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Supported-3448C5?logo=cloudinary&logoColor=white)](https://cloudinary.com)
[![Deployment](https://img.shields.io/badge/Deploy-Vercel--Ready-000000?logo=vercel&logoColor=white)](https://vercel.com)

**EcoGrow** is a precision micro-farming assistant designed to help urban growers, greenhouse managers, and smallholder farmers optimize crop yield, monitor microclimate conditions, diagnose leaf plant diseases via computer vision, and calculate precise drip irrigation requirements.

---

## ✨ Features

### 🌾 1. Multi-Crop Agronomic Engine
- **Crop Profiles**: Built-in target ranges for **Tomatoes** 🍅, **Lettuce/Greens** 🥬, **Strawberries** 🍓, **Sweet Corn** 🌽, and **Rice/Paddy** 🌾.
- **Soil Textures**: Custom drainage factors for **Loamy**, **Sandy**, and **Clay** soils.
- **Environment Simulation Presets**: Quick-trigger microclimate scenarios including *Optimal Greenhouse*, *Drought & Heatwave*, *High Humidity / Mold Risk*, and *Acidic Soil Stress*.

### 📊 2. VPD & Microclimate Sensor Analytics
- **Vapor Pressure Deficit (VPD)**: Real-time physical VPD monitoring (in kPa) to identify plant transpiration stress ($VP_{sat} - VP_{act}$).
- **SVG Circular Health Score Ring**: Animated 0–100 farm health score with dynamic color thresholds (Emerald, Lime, Amber, Crimson).
- **Interactive Sensors**: Real-time sliders for Soil Moisture (%), Temperature (°C), Relative Humidity (%), Solar Light (lux), and Soil pH.

### 📡 3. Live Satellite Weather Telemetry (Open-Meteo)
- **One-Click Weather Sync**: Connects to browser Geolocation and fetches real-time temperature, humidity, and rain forecasts directly from satellite API telemetry.

### 📸 4. Leaf Pathology & Computer Vision Studio
- **HTML Canvas Pixel Scanning**: Scans uploaded foliage photos for chlorophyll density, chlorotic yellowing ratios, and necrotic fungal spot density.
- **Sample Leaf Presets**: Instant diagnostic testing with pre-packaged plant leaf samples (*Healthy Tomato*, *Fungal Blight*, *Nitrogen Chlorosis*, *Pest Attack*).
- **Cloudinary Integration**: Supports direct camera captures and cloud-backed media uploads.
- **Prescriptive Actions**: Categorized disease diagnosis (Fungal, Nutrient Deficiency, Pest, Healthy) with actionable treatment checklists.

### 💧 5. Precision Irrigation & Soil Treatment Planner
- **Growth Stage Adaptability**: Dynamic adjustment for *Seedling*, *Vegetative*, *Flowering*, *Fruiting*, and *Pre-Harvest*.
- **Rain Forecasting**: Adjusts water volume based on rain probability to prevent overwatering and root hypoxia.
- **Actionable Guidance**: Recommends exact water volume (Liters/zone), optimal timing windows (Early Morning vs Dusk), and application methods.

---

## 🔬 Agronomic Calculations & Formulas

### Vapor Pressure Deficit (VPD)
$$VP_{sat} = 0.61078 \times \exp\left(\frac{17.27 \times T}{T + 237.3}\right) \quad (\text{in kPa})$$
$$VP_{act} = VP_{sat} \times \frac{RH}{100}$$
$$VPD = VP_{sat} - VP_{act}$$

* **< 0.4 kPa**: Low transpiration / High fungal mold risk
* **0.4 – 1.2 kPa**: Optimal plant transpiration & nutrient uptake
* **1.2 – 1.6 kPa**: High transpiration stress
* **> 1.6 kPa**: Severe water deficit stress / Stomata closure

---

## 🚀 Quick Start

### Prerequisites
- **Node.js**: `v20.19.0` or `>=22.12.0`
- **npm**: `v10+`

### Installation & Local Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Meherajs/AgriMind.git
   cd AgriMind
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start local development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

4. **Build for production**:
   ```bash
   npm run build
   ```

---

## ⚙️ Environment Variables (Optional)

EcoGrow runs seamlessly out-of-the-box with local leaf analysis. To enable live Cloudinary uploads, copy `.env.example` to `.env`:

```env
VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name_here
VITE_CLOUDINARY_UPLOAD_PRESET=your_unsigned_preset_here
```

---

## 🌐 Deployment

### Deploy to Vercel (Recommended)
1. Push your repository to GitHub (`https://github.com/Meherajs/AgriMind.git`).
2. Log into [Vercel](https://vercel.com) and click **Import Project**.
3. Select your repository.
4. Set Framework Preset to **Vite**.
5. Click **Deploy**.

Alternatively, deploy via Vercel CLI:
```bash
npx vercel
```

---

## 🛠️ Project Structure

```
EcoGrow/
├── public/                 # Static assets & icons
├── src/
│   ├── cloudinary/         # Cloudinary SDK widget & configuration
│   │   ├── config.ts
│   │   └── UploadWidget.tsx
│   ├── utils/              # Agronomic logic & computer vision engine
│   │   ├── agriLogic.ts
│   │   └── weatherApi.ts
│   ├── App.tsx             # Main EcoGrow Dashboard Component
│   ├── App.css             # Glassmorphic Emerald Design System
│   └── main.tsx            # React entry point
├── index.html              # Google Fonts & HTML scaffold
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

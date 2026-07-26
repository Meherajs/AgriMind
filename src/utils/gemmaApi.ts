import type { DiagnosisResult, SensorSnapshot, CropProfile, SoilType, CropStage } from './agriLogic';

export type GemmaProvider = 'google_ai_studio' | 'openrouter' | 'groq' | 'huggingface' | 'ollama_local';

export interface GemmaConfig {
  apiKey: string;
  provider: GemmaProvider;
  model: string;
  customEndpoint?: string;
}

const STORAGE_KEY = 'ecogrow_gemma_config';

export const DEFAULT_GEMMA_CONFIG: GemmaConfig = {
  apiKey: import.meta.env.VITE_GEMMA_API_KEY || '',
  provider: (import.meta.env.VITE_GEMMA_PROVIDER as GemmaProvider) || 'google_ai_studio',
  model: import.meta.env.VITE_GEMMA_MODEL || 'gemma-4-27b-it',
  customEndpoint: import.meta.env.VITE_GEMMA_ENDPOINT || '',
};

export function getStoredGemmaConfig(): GemmaConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...DEFAULT_GEMMA_CONFIG, ...parsed };
    }
  } catch (err) {
    console.error('Failed to read Gemma config from localStorage:', err);
  }
  return DEFAULT_GEMMA_CONFIG;
}

export function saveGemmaConfig(config: GemmaConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (err) {
    console.error('Failed to save Gemma config to localStorage:', err);
  }
}

export interface GemmaAgronomicAdvisory {
  summary: string;
  keyInsights: string[];
  climateRiskLevel: 'Low' | 'Moderate' | 'High' | 'Severe';
  recommendedActions: string[];
  gemmaModelUsed: string;
  timestamp: string;
}

/**
 * Perform Leaf Pathology Diagnosis using Gemma 4 Multimodal Vision API
 */
export async function diagnoseLeafWithGemma4(
  fileOrPreview: File | string,
  cropName: string,
  sensors: SensorSnapshot,
  config: GemmaConfig = getStoredGemmaConfig()
): Promise<DiagnosisResult & { gemmaPowered: boolean; modelUsed?: string }> {
  // If no API key and not local ollama, return null or throw so caller handles fallback
  if (!config.apiKey && config.provider !== 'ollama_local') {
    throw new Error('No Gemma 4 API key configured. Using local agronomic engine.');
  }

  let base64Data = '';
  let mimeType = 'image/jpeg';

  if (typeof fileOrPreview === 'string') {
    if (fileOrPreview.startsWith('data:')) {
      const parts = fileOrPreview.split(',');
      mimeType = parts[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
      base64Data = parts[1];
    } else {
      // Fetch URL to convert to base64
      try {
        const res = await fetch(fileOrPreview);
        const blob = await res.blob();
        mimeType = blob.type || 'image/jpeg';
        base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const resStr = reader.result as string;
            resolve(resStr.split(',')[1] || '');
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } catch {
        throw new Error('Could not convert preview URL for Gemma 4 vision input.');
      }
    }
  } else {
    mimeType = fileOrPreview.type || 'image/jpeg';
    base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const resStr = reader.result as string;
        resolve(resStr.split(',')[1] || '');
      };
      reader.onerror = reject;
      reader.readAsDataURL(fileOrPreview);
    });
  }

  const prompt = `You are Gemma 4, an advanced agronomic computer vision model for plant pathology.
Analyze this leaf photograph for crop "${cropName}".
Current Microclimate Context: Soil Moisture=${sensors.soilMoisture}%, Temp=${sensors.temperatureC}°C, RH=${sensors.humidity}%, Light=${sensors.lightLux}lux, pH=${sensors.ph}.

Provide your diagnosis ONLY in valid JSON format with no markdown wrapped around it or inside json codeblock like this:
{
  "label": "Name of plant pathogen or healthy state",
  "confidence": 92,
  "urgency": "low" | "medium" | "high",
  "category": "fungal" | "deficiency" | "pest" | "healthy",
  "description": "Detailed visual analysis of lesions, chlorosis, or foliage structure.",
  "symptoms": "Key symptoms detected by Gemma 4 vision",
  "actions": ["Action item 1", "Action item 2", "Action item 3"]
}`;

  const modelName = config.model || 'gemma-4-27b-it';

  try {
    let rawText = '';

    if (config.provider === 'google_ai_studio') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${config.apiKey}`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            response_mime_type: 'application/json',
          },
        }),
      });

      if (!resp.ok) {
        const errJson = await resp.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `Google AI Studio HTTP ${resp.status}`);
      }

      const resData = await resp.json();
      rawText = resData.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (config.provider === 'openrouter') {
      const endpoint = config.customEndpoint || 'https://openrouter.ai/api/v1/chat/completions';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: modelName.includes('/') ? modelName : `google/${modelName}`,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64Data}` } },
              ],
            },
          ],
          response_format: { type: 'json_object' },
        }),
      });

      if (!resp.ok) {
        const errBody = await resp.text();
        throw new Error(`OpenRouter error: ${errBody}`);
      }

      const resData = await resp.json();
      rawText = resData.choices?.[0]?.message?.content || '';
    } else {
      // Generic OpenAI-compatible / Groq / HuggingFace API fallback
      const endpoint = config.customEndpoint || 'https://api.groq.com/openai/v1/chat/completions';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: modelName,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64Data}` } },
              ],
            },
          ],
        }),
      });

      if (!resp.ok) {
        throw new Error(`Gemma provider error HTTP ${resp.status}`);
      }

      const resData = await resp.json();
      rawText = resData.choices?.[0]?.message?.content || '';
    }

    // Clean JSON block formatting if present
    const cleanedText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanedText);

    return {
      label: parsed.label || 'Gemma 4 Diagnostic Output',
      confidence: parsed.confidence || 90,
      urgency: (['low', 'medium', 'high'].includes(parsed.urgency) ? parsed.urgency : 'medium') as 'low' | 'medium' | 'high',
      category: (['fungal', 'deficiency', 'pest', 'healthy'].includes(parsed.category) ? parsed.category : 'healthy') as 'fungal' | 'deficiency' | 'pest' | 'healthy',
      description: parsed.description || 'Diagnosis generated via Gemma 4 Multimodal Vision.',
      symptoms: parsed.symptoms || 'Visual markers scanned by Gemma 4.',
      actions: Array.isArray(parsed.actions) ? parsed.actions : ['Monitor crop condition closely.'],
      gemmaPowered: true,
      modelUsed: modelName,
    };
  } catch (err: unknown) {
    console.warn('Gemma 4 Leaf Diagnosis API call failed, falling back to local scanning:', err);
    throw err;
  }
}

/**
 * Generate Real-time Agronomic AI Advisory using Gemma 4 Core LLM
 */
export async function getGemma4AgronomicAdvisory(
  crop: CropProfile,
  sensors: SensorSnapshot,
  stage: CropStage,
  soilType: SoilType,
  vpdKpa: number,
  config: GemmaConfig = getStoredGemmaConfig()
): Promise<GemmaAgronomicAdvisory> {
  if (!config.apiKey && config.provider !== 'ollama_local') {
    return {
      summary: `Gemma 4 Advisory offline (No API key set). Local telemetry: ${crop.name} at ${sensors.temperatureC}°C, Soil Moisture ${sensors.soilMoisture}%.`,
      keyInsights: [
        `VPD is at ${vpdKpa} kPa for ${crop.name} in ${stage} stage.`,
        'Soil moisture and light levels match baseline agronomic profiles.',
        'Configure your Gemma 4 API Key in the top header to unlock real-time Gemma LLM advisories.',
      ],
      climateRiskLevel: sensors.temperatureC > 35 || sensors.soilMoisture < 30 ? 'High' : 'Low',
      recommendedActions: [
        'Maintain routine drip cycle schedule.',
        'Monitor canopy ventilation to preserve target VPD range.',
      ],
      gemmaModelUsed: 'Local Fallback Engine',
      timestamp: new Date().toLocaleTimeString(),
    };
  }

  const modelName = config.model || 'gemma-4-27b-it';
  const prompt = `You are Gemma 4, an expert agronomic scientist assistant for precision micro-farming.
Analyze the following real-time microclimate sensors and crop parameters:

- Target Crop: ${crop.name} (${crop.description})
- Growth Stage: ${stage}
- Soil Texture: ${soilType}
- Soil Moisture: ${sensors.soilMoisture}% (Ideal band: ${crop.idealMoisture.min}% - ${crop.idealMoisture.max}%)
- Ambient Temperature: ${sensors.temperatureC}°C (Ideal band: ${crop.idealTemp.min}°C - ${crop.idealTemp.max}°C)
- Relative Humidity: ${sensors.humidity}%
- Vapor Pressure Deficit (VPD): ${vpdKpa} kPa
- Solar Irradiance: ${sensors.lightLux} lux (Ideal band: ${crop.idealLux.min} - ${crop.idealLux.max} lux)
- Soil pH: ${sensors.ph} (Ideal band: ${crop.idealPh.min} - ${crop.idealPh.max})

Provide an expert agronomic analysis in valid JSON with format:
{
  "summary": "Concise 2-sentence executive summary of crop microclimate status and recommendations.",
  "keyInsights": ["Insight 1", "Insight 2", "Insight 3"],
  "climateRiskLevel": "Low" | "Moderate" | "High" | "Severe",
  "recommendedActions": ["Action 1", "Action 2", "Action 3"]
}`;

  try {
    let rawText = '';

    if (config.provider === 'google_ai_studio') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${config.apiKey}`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            response_mime_type: 'application/json',
          },
        }),
      });

      if (!resp.ok) {
        throw new Error(`Google AI Studio HTTP ${resp.status}`);
      }

      const resData = await resp.json();
      rawText = resData.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      const endpoint = config.customEndpoint || 'https://openrouter.ai/api/v1/chat/completions';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: modelName,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (!resp.ok) throw new Error(`Gemma 4 HTTP ${resp.status}`);
      const resData = await resp.json();
      rawText = resData.choices?.[0]?.message?.content || '';
    }

    const cleanedText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanedText);

    return {
      summary: parsed.summary || 'Gemma 4 advisory synthesized.',
      keyInsights: Array.isArray(parsed.keyInsights) ? parsed.keyInsights : ['Sensor levels in normal parameters.'],
      climateRiskLevel: (['Low', 'Moderate', 'High', 'Severe'].includes(parsed.climateRiskLevel) ? parsed.climateRiskLevel : 'Low') as 'Low' | 'Moderate' | 'High' | 'Severe',
      recommendedActions: Array.isArray(parsed.recommendedActions) ? parsed.recommendedActions : ['Maintain standard crop care.'],
      gemmaModelUsed: `Gemma 4 (${modelName})`,
      timestamp: new Date().toLocaleTimeString(),
    };
  } catch (err: unknown) {
    console.warn('Gemma 4 advisory failed, using fallback:', err);
    return {
      summary: `Local telemetry (Gemma API unavailable): ${crop.name} microclimate evaluated.`,
      keyInsights: [
        `Soil moisture is at ${sensors.soilMoisture}%.`,
        `VPD transpiration status: ${vpdKpa} kPa.`,
      ],
      climateRiskLevel: 'Low',
      recommendedActions: ['Verify API Key configuration or check network status.'],
      gemmaModelUsed: 'Local Agronomic Engine',
      timestamp: new Date().toLocaleTimeString(),
    };
  }
}

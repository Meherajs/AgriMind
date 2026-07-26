export interface WeatherData {
  city: string;
  temperatureC: number;
  humidity: number;
  rainChance: number;
  weatherCondition: string;
  isLive: boolean;
}

/**
 * Fetch live weather data using Open-Meteo free API (no API key required)
 */
export async function fetchLiveWeather(lat: number, lon: number): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code&hourly=precipitation_probability&forecast_days=1`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Weather API error: ${response.statusText}`);
  }

  const data = await response.json();

  const temp = Math.round(data.current.temperature_2m);
  const rh = Math.round(data.current.relative_humidity_2m);
  const precipProbabilities: number[] = data.hourly?.precipitation_probability || [];
  const maxRain = precipProbabilities.length > 0 ? Math.max(...precipProbabilities.slice(0, 12)) : 20;

  const weatherCode = data.current.weather_code;
  const condition = getWeatherConditionLabel(weatherCode);

  return {
    city: `Lat ${lat.toFixed(2)}, Lon ${lon.toFixed(2)}`,
    temperatureC: temp,
    humidity: rh,
    rainChance: maxRain,
    weatherCondition: condition,
    isLive: true,
  };
}

function getWeatherConditionLabel(code: number): string {
  if (code === 0) return 'Clear Sky ☀️';
  if (code >= 1 && code <= 3) return 'Partly Cloudy ⛅';
  if (code >= 45 && code <= 48) return 'Foggy 🌫️';
  if (code >= 51 && code <= 67) return 'Rain / Drizzle 🌧️';
  if (code >= 71 && code <= 77) return 'Snow ❄️';
  if (code >= 80 && code <= 82) return 'Showers 🌦️';
  if (code >= 95) return 'Thunderstorm 🌩️';
  return 'Overcast ☁️';
}

/**
 * Get user location from browser Geolocation API
 */
export function getUserLocation(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
      },
      (err) => {
        reject(err);
      },
      { timeout: 8000 }
    );
  });
}

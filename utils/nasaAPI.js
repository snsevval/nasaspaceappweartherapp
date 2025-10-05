import axios from 'axios';

const NASA_BASE_URL = 'https://power.larc.nasa.gov/api/temporal/daily/point';

export const fetchWeatherData = async (latitude, longitude, date) => {
  try {
    const targetMonth = date.substring(5, 7);
    const targetDay = date.substring(8, 10);
    
    const currentYear = new Date().getFullYear();
    const startYear = currentYear - 20;
    
    const startDate = `${startYear}${targetMonth}${targetDay}`;
    const endDate = `${currentYear}${targetMonth}${targetDay}`;

    const response = await axios.get(NASA_BASE_URL, {
      params: {
        parameters: 'T2M,PRECTOTCORR,WS2M,RH2M',
        community: 'RE',
        longitude: longitude,
        latitude: latitude,
        start: startDate,
        end: endDate,
        format: 'JSON'
      }
    });

    return response.data;
  } catch (error) {
    console.error('NASA API Error:', error);
    throw error;
  }
};

export const calculateRisks = (weatherData) => {
  const params = weatherData.properties.parameter;
  
  const temps = Object.values(params.T2M || {});
  const precip = Object.values(params.PRECTOTCORR || {});
  const wind = Object.values(params.WS2M || {});
  const humidity = Object.values(params.RH2M || {});

  return {
    tooHot: calculateProbability(temps, (t) => t > 35),
    tooCold: calculateProbability(temps, (t) => t < 0),
    tooWindy: calculateProbability(wind, (w) => w > 40),
    tooWet: calculateProbability(precip, (p) => p > 20),
    tooUncomfortable: calculateProbability(humidity, (h) => h > 80)
  };
};

const calculateProbability = (data, condition) => {
  if (!data || data.length === 0) return 0;
  const total = data.length;
  const matches = data.filter(condition).length;
  return Math.round((matches / total) * 100);
};
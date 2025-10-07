const API_KEY = "26ca4d17ab7073188de43040d3cbaf93";

// Initialize map when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Add a small delay to ensure CSS animations trigger properly
    setTimeout(() => {
        document.body.style.animation = 'fadeIn 0.8s ease-out forwards';
    }, 100);
    
    // Initialize map centered on Ghana
    const map = L.map('map').setView([7.9465, -1.0232], 7);
    
    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Add Ghana boundary (approximate)
    const ghanaBounds = [
        [4.5, -3.5],  // Southwest
        [11.5, 1.5]   // Northeast
    ];
    
    // Restrict map to Ghana region
    map.setMaxBounds(ghanaBounds);
    
    let currentMarker = null;

    // Map click event
    map.on('click', function(e) {
        const lat = e.latlng.lat;
        const lon = e.latlng.lng;
        
        // Add/update marker
        if (currentMarker) {
            map.removeLayer(currentMarker);
        }
        currentMarker = L.marker([lat, lon]).addTo(map);
        
        // Get weather for clicked location
        getWeatherData(lat, lon, `Latitude: ${lat.toFixed(4)}, Longitude: ${lon.toFixed(4)}`);
    });

    // Add markers for all 16 regional capitals of Ghana
    const regionalCapitals = [
        { name: 'Accra', region: 'Greater Accra', lat: 5.5560, lon: -0.1969 },
        { name: 'Kumasi', region: 'Ashanti', lat: 6.6885, lon: -1.6244 },
        { name: 'Tamale', region: 'Northern', lat: 9.4034, lon: -0.8424 },
        { name: 'Cape Coast', region: 'Central', lat: 5.1053, lon: -1.2466 },
        { name: 'Sekondi-Takoradi', region: 'Western', lat: 4.9333, lon: -1.7500 },
        { name: 'Sunyani', region: 'Bono', lat: 7.3333, lon: -2.3167 },
        { name: 'Techiman', region: 'Bono East', lat: 7.5833, lon: -1.9333 },
        { name: 'Koforidua', region: 'Eastern', lat: 6.0833, lon: -0.2500 },
        { name: 'Nalerigu', region: 'North East', lat: 10.4833, lon: -0.3667 },
        { name: 'Wa', region: 'Upper West', lat: 10.0500, lon: -2.5000 },
        { name: 'Bolgatanga', region: 'Upper East', lat: 10.7833, lon: -0.8500 },
        { name: 'Damongo', region: 'Savannah', lat: 9.5833, lon: -2.5333 },
        { name: 'Goaso', region: 'Ahafo', lat: 6.4500, lon: -2.7500 },
        { name: 'Ho', region: 'Volta', lat: 6.6000, lon: 0.4667 },
        { name: 'Gbawe', region: 'Western North', lat: 5.9167, lon: -2.4167 },
        { name: 'Juaso', region: 'Ahafo Ano North', lat: 6.7500, lon: -1.5000 }
    ];

    regionalCapitals.forEach(city => {
        L.marker([city.lat, city.lon])
            .addTo(map)
            .bindPopup(`<b>${city.name}</b><br>${city.region} Region<br>Click for weather`)
            .on('click', function() {
                getWeatherData(city.lat, city.lon, `${city.name}, ${city.region} Region`);
            });
    });
});

// Toggle custom coordinates form
function toggleCustomCoords() {
    const form = document.getElementById('customCoordsForm');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

// Get weather for custom coordinates
function getWeatherForCustomCoords() {
    const lat = document.getElementById('latitude').value;
    const lon = document.getElementById('longitude').value;
    const locationName = `Custom Location (${lat}, ${lon})`;
    
    if (!lat || !lon) {
        showError('Please enter both latitude and longitude values.');
        return;
    }
    
    // Validate latitude and longitude ranges
    if (lat < -90 || lat > 90) {
        showError('Latitude must be between -90 and 90.');
        return;
    }
    
    if (lon < -180 || lon > 180) {
        showError('Longitude must be between -180 and 180.');
        return;
    }
    
    getWeatherData(lat, lon, locationName);
}

async function getLocationFromIP() {
    showLoading();
    
    try {
        const response = await fetch('http://ip-api.com/json/');
        const data = await response.json();
        
        if (data.status === 'success') {
            const locationName = `${data.city}, ${data.regionName}, ${data.country}`;
            await getWeatherData(data.lat, data.lon, locationName);
            
            // Update map view and add marker
            const map = L.map.prototype._loaded ? L.map.prototype : window.mapInstance;
            if (map) {
                map.setView([data.lat, data.lon], 10);
                if (window.currentMarker) {
                    map.removeLayer(window.currentMarker);
                }
                window.currentMarker = L.marker([data.lat, data.lon]).addTo(map);
            }
        } else {
            throw new Error('Failed to get location from IP');
        }
    } catch (error) {
        showError('Failed to get your location. Please try clicking on the map instead.');
    }
}

async function getWeatherData(lat, lon, locationName) {
    showLoading();
    
    try {
        // Get current weather
        const currentWeatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
        const currentResponse = await fetch(currentWeatherUrl);
        
        if (!currentResponse.ok) {
            throw new Error(`Current weather API error: ${currentResponse.status}`);
        }
        
        const currentData = await currentResponse.json();
        
        // Get 5-day forecast
        const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
        const forecastResponse = await fetch(forecastUrl);
        
        if (!forecastResponse.ok) {
            throw new Error(`Forecast API error: ${forecastResponse.status}`);
        }
        
        const forecastData = await forecastResponse.json();
        
        displayWeatherData(currentData, forecastData, locationName);
        hideLoading();
    } catch (error) {
        showError('Failed to fetch weather data. Please check your API key and try again. Error: ' + error.message);
    }
}

function displayWeatherData(currentData, forecastData, locationName) {
    // Display location info
    document.getElementById('locationInfo').innerHTML = `
        <div class="location-info">
            <h3>📍 ${locationName}</h3>
            <p>Country: ${currentData.sys.country}</p>
            <p>Coordinates: ${currentData.coord.lat.toFixed(4)}, ${currentData.coord.lon.toFixed(4)}</p>
        </div>
    `;

    // Display current weather
    const current = currentData.main;
    const weather = currentData.weather[0];
    const wind = currentData.wind;
    const sys = currentData.sys;
    
    const sunrise = new Date(sys.sunrise * 1000).toLocaleTimeString();
    const sunset = new Date(sys.sunset * 1000).toLocaleTimeString();
    
    document.getElementById('currentWeather').innerHTML = `
        <div class="current-weather">
            <h2>Current Weather</h2>
            <div class="temperature">${Math.round(current.temp)}°C</div>
            <p>Feels like ${Math.round(current.feels_like)}°C</p>
            <p>${weather.description}</p>
            
            <div class="weather-details">
                <div class="detail-item">
                    <div>💨 Wind</div>
                    <div>${wind.speed} m/s</div>
                </div>
                <div class="detail-item">
                    <div>💧 Humidity</div>
                    <div>${current.humidity}%</div>
                </div>
                <div class="detail-item">
                    <div>🌅 Sunrise</div>
                    <div>${sunrise}</div>
                </div>
                <div class="detail-item">
                    <div>🌇 Sunset</div>
                    <div>${sunset}</div>
                </div>
                <div class="detail-item">
                    <div>👁️ Visibility</div>
                    <div>${currentData.visibility / 1000} km</div>
                </div>
                <div class="detail-item">
                    <div>🌡️ Pressure</div>
                    <div>${current.pressure} hPa</div>
                </div>
            </div>
        </div>
    `;

    // Display 5-day forecast - group by day and take one forecast per day
    const dailyForecasts = {};
    
    forecastData.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const dateKey = date.toDateString();
        
        if (!dailyForecasts[dateKey]) {
            dailyForecasts[dateKey] = item;
        }
    });
    
    const forecastDays = Object.values(dailyForecasts).slice(0, 5);
    
    const forecastHtml = forecastDays.map(day => {
        const date = new Date(day.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
        const dateString = date.toLocaleDateString();
        
        return `
            <div class="forecast-item">
                <div class="forecast-date">${dayName}</div>
                <div>${dateString}</div>
                <div class="forecast-icon">
                    ${getWeatherEmoji(day.weather[0].main)}
                </div>
                <div class="forecast-temp">
                    ${Math.round(day.main.temp)}°C
                </div>
                <div style="margin-top: 10px;">
                    <small>${day.weather[0].description}</small>
                </div>
                <div style="margin-top: 5px;">
                    <small><i class="fas fa-tint" style="color: #4682B4;"></i> Humidity: ${day.main.humidity}%</small>
                </div>
                <div style="margin-top: 5px;">
                    <small><i class="fas fa-wind" style="color: #87CEEB;"></i> Wind: ${day.wind.speed} m/s</small>
                </div>
            </div>
        `;
    }).join('');

    document.getElementById('forecast').innerHTML = forecastHtml;
    document.getElementById('forecastContainer').style.display = 'block';
}

function getWeatherEmoji(weather) {
    const iconMap = {
        'Clear': '<i class="fas fa-sun" style="color: #FFD700;"></i>',
        'Clouds': '<i class="fas fa-cloud" style="color: #B0C4DE;"></i>',
        'Rain': '<i class="fas fa-cloud-rain" style="color: #4682B4;"></i>',
        'Drizzle': '<i class="fas fa-cloud-sun-rain" style="color: #87CEEB;"></i>',
        'Thunderstorm': '<i class="fas fa-bolt" style="color: #FFD700;"></i>',
        'Snow': '<i class="fas fa-snowflake" style="color: #87CEEB;"></i>',
        'Mist': '<i class="fas fa-smog" style="color: #C0C0C0;"></i>',
        'Fog': '<i class="fas fa-smog" style="color: #C0C0C0;"></i>',
        'Haze': '<i class="fas fa-smog" style="color: #C0C0C0;"></i>'
    };
    return iconMap[weather] || '<i class="fas fa-cloud-sun" style="color: #FFD700;"></i>';
}

function showLoading() {
    document.getElementById('loading').style.display = 'block';
    document.getElementById('error').style.display = 'none';
    document.getElementById('currentWeather').innerHTML = '';
    document.getElementById('locationInfo').innerHTML = '';
    document.getElementById('forecastContainer').style.display = 'none';
}

function hideLoading() {
    document.getElementById('loading').style.display = 'none';
}

function showError(message) {
    document.getElementById('error').innerHTML = message;
    document.getElementById('error').style.display = 'block';
    document.getElementById('loading').style.display = 'none';
}

function clearWeather() {
    document.getElementById('currentWeather').innerHTML = '';
    document.getElementById('locationInfo').innerHTML = '';
    document.getElementById('forecastContainer').style.display = 'none';
    document.getElementById('error').style.display = 'none';
    document.getElementById('loading').style.display = 'none';
    
    // Clear map marker if it exists
    const mapElements = document.querySelectorAll('#map');
    if (mapElements.length > 0 && window.currentMarker) {
        try {
            window.currentMarker.remove();
            window.currentMarker = null;
        } catch (e) {
            console.log("Could not remove marker");
        }
    }
    
    // Clear custom coordinates form
    document.getElementById('latitude').value = '';
    document.getElementById('longitude').value = '';
}

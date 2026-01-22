$(document).ready(function () {
  const weatherBackground = $('#weatherBg');
  const weatherCardsContainer = $('#weatherCards');
  const languageSelect = $('#languageSelect');
  const daysSelect = $('#daysSelect');
  const cityInputField = $('#cityInput');
  const cityForm = $('#cityForm');
  let previousWeatherType = null;
  function formatDate(dateObject, locale) {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit'
    }).format(dateObject);
  }
  function getWeatherInfo(weatherCode) {
    if (weatherCode === 0) return { icon: '☀', text: 'Sunny', type: 'sun' };
    if (_.includes([1, 2, 3], weatherCode)) return { icon: '☁', text: 'Cloudy', type: 'cloud' };
    if (_.includes([71, 73, 75], weatherCode)) return { icon: '❄', text: 'Snow', type: 'snow' };
    if (_.includes([51, 53, 61, 63, 65, 80], weatherCode)) return { icon: '🌧', text: 'Rain', type: 'rain' };
    if (_.includes([95, 96, 99], weatherCode)) return { icon: '⛈', text: 'Storm', type: 'storm' };
    return { icon: '🌤', text: 'Changeable', type: 'cloud' };
  }
  function renderWeatherBackground(currentType, previousType) {
    if (previousType === 'sun' && currentType !== 'sun') {
      $('.sun')
        .removeClass('rise')
        .addClass('set');
      setTimeout(() => $('.sun').remove(), 2000);
    }
    weatherBackground.empty();
    if (currentType === 'sun') {
      weatherBackground.append('<div class="sun rise"></div>');
    }
    if (_.includes(['cloud', 'rain', 'storm'], currentType)) {
      weatherBackground.append('<div class="cloud"></div>');
    }
    if (_.includes(['rain', 'storm'], currentType)) {
      _.times(120, () => {
        $('<div class="drop"></div>')
          .css({
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random()}s`
          })
          .appendTo(weatherBackground);
      });
    }
    if (currentType === 'snow') {
      _.times(80, () => {
        $('<div class="snowflake"></div>')
          .css({
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 4}s`
          })
          .appendTo(weatherBackground);
      });
    }
  }
  async function getCityCoordinates(cityName, locale) {
    const response = await axios.get(
      'https://geocoding-api.open-meteo.com/v1/search',
      {
        params: {
          name: cityName,
          count: 1,
          language: locale,
          format: 'json'
        }
      }
    );
    if (!response.data.results) {
      throw new Error('City not found');
    }
    return response.data.results[0];
  }
  async function getWeatherForecast(latitude, longitude, numberOfDays) {
    const response = await axios.get(
      'https://api.open-meteo.com/v1/forecast',
      {
        params: {
          latitude,
          longitude,
          daily: 'temperature_2m_max,temperature_2m_min,weathercode',
          forecast_days: numberOfDays,
          timezone: 'auto'
        }
      }
    );
    return response.data;
  }
  function renderWeatherCards(weatherData, cityName, locale) {
    weatherCardsContainer.empty();
    const todayType = getWeatherInfo(weatherData.daily.weathercode[0]).type;
    renderWeatherBackground(todayType, previousWeatherType);
    previousWeatherType = todayType;
    const dates = _.map(weatherData.daily.time, date => new Date(date));
    _.forEach(dates, (dateObject, index) => {
      const weather = getWeatherInfo(weatherData.daily.weathercode[index]);
      weatherCardsContainer.append(`
        <div class="card">
          <h3>${formatDate(dateObject, locale)}</h3>
          <p>${cityName}</p>
          <div class="icon">${weather.icon}</div>
          <p><strong>${weather.text}</strong></p>
          <p>
            ${weatherData.daily.temperature_2m_min[index]}°C –
            ${weatherData.daily.temperature_2m_max[index]}°C
          </p>
        </div>
      `);
    });
  }
  cityForm.on('submit', async function (event) {
    event.preventDefault();
    try {
      const cityCoordinates = await getCityCoordinates(
        cityInputField.val(),
        languageSelect.val()
      );
      const weatherForecast = await getWeatherForecast(
        cityCoordinates.latitude,
        cityCoordinates.longitude,
        daysSelect.val()
      );
      renderWeatherCards(
        weatherForecast,
        cityCoordinates.name,
        languageSelect.val()
      );
    } catch (error) {
      alert(error.message);
    }
  });
});
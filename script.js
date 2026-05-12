const POLYGON_API_KEY = "BzonO8N0m5l19v1Zz7anjPlRHPxrQUwQ";

let stockChart;
let dogBreeds = [];
let currentBreedPage = 0;
const BREEDS_PER_PAGE = 10;

function setupAudioCommands() {
  if (!window.annyang) {
    updateAudioStatus("Annyang is not supported in this browser.");
    return;
  }

  const commands = {
    hello: function () {
      alert("Hello World");
    },
    "change the color to *color": function (color) {
      changePageColor(color);
    },
    "change background color to *color": function (color) {
      changePageColor(color);
    },
    "change the background color to *color": function (color) {
      changePageColor(color);
    },
    "navigate to *page": function (page) {
      navigateToPage(page);
    },
    "lookup :stock": function (stock) {
      runVoiceStockLookup(stock);
    },
    "lookup *stock": function (stock) {
      runVoiceStockLookup(stock);
    },
    "look up :stock": function (stock) {
      runVoiceStockLookup(stock);
    },
    "look up *stock": function (stock) {
      runVoiceStockLookup(stock);
    },
    "load dog breed *breedName": function (breedName) {
      showBreedInfoByName(breedName);
    },
  };

  annyang.removeCommands();
  annyang.addCommands(commands);
}

function changePageColor(color) {
  const cleanColor = color.toLowerCase().trim();

  // The page has a decorative background image, so remove it first.
  // Otherwise the color changes, but the pattern/gradient covers it.
  document.body.style.backgroundImage = "none";
  document.body.style.backgroundColor = cleanColor;

  updateAudioStatus("Changed background color to " + cleanColor + ".");
}

function turnOnAudio() {
  if (window.annyang) {
    setupAudioCommands();
    annyang.start({ autoRestart: true, continuous: false });
    updateAudioStatus("Audio is on. Try saying a command!");
  } else {
    updateAudioStatus("Sorry, audio commands are not supported here.");
  }
}

function turnOffAudio() {
  if (window.annyang) {
    annyang.abort();
    updateAudioStatus("Audio is off.");
  }
}

function updateAudioStatus(text) {
  const status = document.getElementById("audioStatus");
  if (status) {
    status.textContent = text;
  }
}

function navigateToPage(page) {
  const cleanPage = page.toLowerCase().trim();

  if (cleanPage.includes("home")) {
    window.location.href = "index.html";
  } else if (cleanPage.includes("stock")) {
    window.location.href = "stocks.html";
  } else if (cleanPage.includes("dog")) {
    window.location.href = "dogs.html";
  } else {
    updateAudioStatus(
      "I did not recognize that page. Try home, stocks, or dogs.",
    );
  }
}

async function loadQuote() {
  const quoteText = document.getElementById("quoteText");
  const quoteAuthor = document.getElementById("quoteAuthor");

  const backupQuotes = [
    {
      quote: "Small steps still move you forward.",
      author: "Student Reminder",
    },
    { quote: "Make it simple, but make it work.", author: "Class Activities" },
    {
      quote: "A little progress each day adds up.",
      author: "Student Reminder",
    },
    { quote: "Good work starts with trying.", author: "Class Activities" },
  ];

  try {
    const response = await fetch("https://dummyjson.com/quotes/random");
    const data = await response.json();

    if (hasReligiousWords(data.quote) || hasReligiousWords(data.author)) {
      showBackupQuote(quoteText, quoteAuthor, backupQuotes);
    } else {
      quoteText.textContent = "\u201c" + data.quote + "\u201d";
      quoteAuthor.textContent = "- " + data.author;
    }
  } catch (error) {
    showBackupQuote(quoteText, quoteAuthor, backupQuotes);
  }
}

function hasReligiousWords(text) {
  const words = [
    "god",
    "lord",
    "faith",
    "pray",
    "prayer",
    "religion",
    "religious",
    "church",
    "christ",
    "bible",
    "heaven",
  ];
  const lowerText = String(text).toLowerCase();
  return words.some((word) => lowerText.includes(word));
}

function showBackupQuote(quoteText, quoteAuthor, backupQuotes) {
  const randomIndex = Math.floor(Math.random() * backupQuotes.length);
  const selected = backupQuotes[randomIndex];
  quoteText.textContent = "\u201c" + selected.quote + "\u201d";
  quoteAuthor.textContent = "- " + selected.author;
}

function cleanStockTicker(ticker) {
  return String(ticker)
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}

function runVoiceStockLookup(stock) {
  const input = document.getElementById("stockInput");
  const daysSelect = document.getElementById("daysSelect");

  if (!input || !daysSelect) {
    updateAudioStatus("Go to the Stocks page first, then say Lookup MSFT.");
    return;
  }

  const ticker = cleanStockTicker(stock);
  input.value = ticker;
  daysSelect.value = "30";
  updateAudioStatus("Looking up " + ticker + " for 30 days.");
  lookupStock(ticker, 30);
}

function lookupStockFromForm() {
  const ticker = cleanStockTicker(document.getElementById("stockInput").value);
  const days = Number(document.getElementById("daysSelect").value);
  document.getElementById("stockInput").value = ticker;
  lookupStock(ticker, days);
}

async function lookupStock(ticker, days) {
  const message = document.getElementById("stockMessage");

  if (!ticker) {
    message.textContent = "Please enter a stock ticker.";
    return;
  }

  if (POLYGON_API_KEY === "PASTE_YOUR_POLYGON_API_KEY_HERE") {
    message.textContent =
      "Add your free Polygon.io API key in script.js first, then this chart will load.";
    return;
  }

  message.textContent = "Loading " + ticker + " for " + days + " days...";

  const today = new Date();
  const start = new Date();
  start.setDate(today.getDate() - days);

  const startDate = formatDate(start);
  const endDate = formatDate(today);

  const url =
    "https://api.polygon.io/v2/aggs/ticker/" +
    ticker +
    "/range/1/day/" +
    startDate +
    "/" +
    endDate +
    "?adjusted=true&sort=asc&apiKey=" +
    POLYGON_API_KEY;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      message.textContent =
        "No stock data found. Check the ticker and try again.";
      return;
    }

    const labels = data.results.map((day) =>
      new Date(day.t).toLocaleDateString(),
    );
    const prices = data.results.map((day) => day.c);

    drawStockChart(ticker, labels, prices);
    message.textContent = "Showing closing prices for " + ticker + ".";
  } catch (error) {
    message.textContent = "Something went wrong loading the stock chart.";
  }
}

function formatDate(date) {
  return date.toISOString().split("T")[0];
}

function drawStockChart(ticker, labels, prices) {
  const canvas = document.getElementById("stockChart");

  if (stockChart) {
    stockChart.destroy();
  }

  stockChart = new Chart(canvas, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: ticker + " Closing Price",
          data: prices,
          borderWidth: 3,
          tension: 0.25,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: false,
        },
      },
    },
  });
}

async function loadTopStocks() {
  const tableBody = document.getElementById("topStocksBody");

  try {
    const response = await fetch(
      "https://apewisdom.io/api/v1.0/filter/all-stocks/page/1",
    );
    const data = await response.json();
    const stocks = data.results.slice(0, 5);

    tableBody.innerHTML = "";

    stocks.forEach((stock) => {
      const ticker = stock.ticker;
      const upvotes = Number(stock.upvotes);
      const sentimentImage = upvotes > 1 ? "bullish.svg" : "bearish.svg";
      const sentimentText = upvotes > 1 ? "Bullish" : "Bearish";

      const row = document.createElement("tr");
      row.innerHTML = `
        <td><a href="https://finance.yahoo.com/quote/${ticker}" target="_blank">${ticker}</a></td>
        <td>${stock.mentions}</td>
        <td class="stock-feeling-cell"><img class="stock-feeling-img" src="${sentimentImage}" alt="${sentimentText} icon"> ${sentimentText}</td>
      `;
      tableBody.appendChild(row);
    });
  } catch (error) {
    tableBody.innerHTML =
      "<tr><td colspan='3'>Could not load top stocks. Make sure the CORS extension is on.</td></tr>";
  }
}

async function loadDogPictures() {
  const slides = document.getElementById("dogSlides");

  try {
    const response = await fetch("https://dog.ceo/api/breeds/image/random/10");
    const data = await response.json();

    slides.innerHTML = "";

    data.message.forEach((imageUrl) => {
      const slide = document.createElement("div");
      slide.setAttribute("class", "swiper-slide");
      slide.innerHTML = `<img src="${imageUrl}" alt="Random dog picture">`;
      slides.appendChild(slide);
    });

    new Swiper(".dogSwiper", {
      loop: true,
      pagination: {
        el: ".swiper-pagination",
        clickable: true,
      },
      navigation: {
        nextEl: ".swiper-button-next",
        prevEl: ".swiper-button-prev",
      },
    });
  } catch (error) {
    slides.innerHTML =
      "<div class='swiper-slide'>Could not load dog pictures.</div>";
  }
}

async function loadDogBreeds() {
  const breedButtons = document.getElementById("breedButtons");

  try {
    const response = await fetch("https://dogapi.dog/api/v2/breeds");
    const data = await response.json();
    dogBreeds = data.data;
    currentBreedPage = 0;
    showBreedPage();
  } catch (error) {
    breedButtons.textContent =
      "Could not load dog breeds. Make sure the CORS extension is on.";
  }
}

function showBreedPage() {
  const breedButtons = document.getElementById("breedButtons");
  const breedPageStatus = document.getElementById("breedPageStatus");

  if (!breedButtons || dogBreeds.length === 0) {
    return;
  }

  const start = currentBreedPage * BREEDS_PER_PAGE;
  const end = start + BREEDS_PER_PAGE;
  const breedsToShow = dogBreeds.slice(start, end);

  breedButtons.innerHTML = "";

  breedsToShow.forEach((breed) => {
    const button = document.createElement("button");
    button.textContent = breed.attributes.name;
    button.setAttribute("class", "dog-choice-button");
    button.onclick = function () {
      showBreedInfo(breed);
    };
    breedButtons.appendChild(button);
  });

  if (breedPageStatus) {
    const totalPages = Math.ceil(dogBreeds.length / BREEDS_PER_PAGE);
    breedPageStatus.textContent =
      "Showing breeds " +
      (start + 1) +
      "-" +
      Math.min(end, dogBreeds.length) +
      " of " +
      dogBreeds.length +
      " (Page " +
      (currentBreedPage + 1) +
      " of " +
      totalPages +
      ")";
  }
}

function nextBreedPage() {
  const totalPages = Math.ceil(dogBreeds.length / BREEDS_PER_PAGE);
  if (currentBreedPage < totalPages - 1) {
    currentBreedPage++;
  } else {
    currentBreedPage = 0;
  }
  showBreedPage();
}

function previousBreedPage() {
  const totalPages = Math.ceil(dogBreeds.length / BREEDS_PER_PAGE);
  if (currentBreedPage > 0) {
    currentBreedPage--;
  } else {
    currentBreedPage = totalPages - 1;
  }
  showBreedPage();
}

function showBreedInfoByName(breedName) {
  const cleanName = breedName.toLowerCase().trim();
  const foundBreed = dogBreeds.find((breed) =>
    breed.attributes.name.toLowerCase().includes(cleanName),
  );

  if (foundBreed) {
    showBreedInfo(foundBreed);
  } else {
    const info = document.getElementById("breedInfo");
    if (info) {
      info.innerHTML = `<div class="dog-info-box"><h3>Breed not found</h3><p>Try clicking a breed button or saying the breed name another way.</p></div>`;
    }
  }
}

function showBreedInfo(breed) {
  const info = document.getElementById("breedInfo");
  const attributes = breed.attributes;
  const life = attributes.life || {};

  info.innerHTML = `
    <div class="dog-info-box">
      <h2>${attributes.name}</h2>
      <p>${attributes.description || "No description available."}</p>
      <p><strong>Minimum Life:</strong> ${life.min || "Unknown"} years</p>
      <p><strong>Maximum Life:</strong> ${life.max || "Unknown"} years</p>
    </div>
  `;
}

setupAudioCommands();

const startBtn = document.getElementById("start-btn");
const labelContainer = document.getElementById("label-container");
const webcam = document.getElementById("webcam");
const scanScreen = document.getElementById("scan-screen");
const resultScreen = document.getElementById("result-section");

const MODEL_URL = "./model/";
const CONFIDENCE_THRESHOLD = 0.80;
const STABLE_TIME = 1000;

let model;
let stream;

// Coffee information

const coffees = {
  Joyeux: {
    name: "Café Joyeux",
    intensity: 5,
    taste: "Balanced and harmonious, with a lingering finish.",
    notes: ["Toasted cereals", "Biscuit", "Nuts"],
    cup: "Espresso (40 ml) or Lungo (110 ml)",
    scores: [3, 2, 3, 3],
    milk: "Recommended as a cappuccino. Milk adds a creamy texture and brings out roasted and almond notes.",
    origin: "Arabica beans from China (Yunnan) and Uganda.",
    extra: "A portion of the sales supports employment opportunities for people with intellectual and cognitive disabilities through Café Joyeux.",
    source: "Nespresso Belgium"
  },

  Colombia: {
    name: "Master Origin Colombia",
    intensity: 6,
    taste: "Balanced and fruity, with refreshing acidity and subtle wine-like flavours.",
    notes: ["Sweet berries", "Wine-like notes"],
    cup: "Espresso (40 ml) or Lungo (110 ml)",
    scores: [2, 5, 2, 3],
    milk: "Creates a creamy cappuccino with sweet biscuit notes.",
    origin: "Arabica beans from the high-altitude Aguadas region in the Colombian Andes.",
    extra: "The coffee cherries are left to ripen longer before harvesting, developing their distinctive fruity character.",
    source: "Nespresso Belgium and Nespresso Netherlands"
  },

  Stockholm: {
    name: "Stockholm Fortissio Lungo",
    intensity: 8,
    taste: "Rich and full-bodied, combining sweetness with a lively bitterness.",
    notes: ["Malted cereals", "Roasted notes"],
    cup: "Lungo (110 ml)",
    scores: [3, 2, 4, 3],
    milk: "Best enjoyed black to appreciate its distinctive aromatic profile.",
    origin: "Colombian Arabica and Indian Monsooned Malabar Arabica beans.",
    extra: "The Indian beans are exposed to monsoon winds, contributing to the characteristic flavour inspired by Swedish coffee culture.",
    source: "Nespresso Belgium"
  },

  Tokyo: {
    name: "Tokyo Vivalto Lungo",
    intensity: 6,
    taste: "Delicate and complex, with floral aromas and subtle acidity.",
    notes: ["Jasmine", "Rose", "Roasted notes", "A hint of red fruit"],
    cup: "Lungo (110 ml)",
    scores: [2, 1, 3, 3],
  milk: null,
    origin: "Ethiopian Arabica and washed Mexican Arabica beans.",
    extra: "The Ethiopian beans are lightly roasted to preserve their floral character, while the Mexican beans are roasted longer to develop body and intensity.",
    source: "Nespresso Belgium"
  },

  Napoli: {
    name: "Ispirazione Napoli",
    intensity: 13,
    taste: "Exceptionally intense and creamy, with a thick body and a pleasantly bitter finish.",
    notes: "Cocoa and intense roasted notes.",
    notes: ["Cocoa", "Intense roasted notes"],
    scores: [5, 1, 5, 5],
    milk: "Recommended as an Espresso Macchiato. Milk reveals bittersweet cocoa and rich caramel aromas.",
    origin: "Mainly Robusta beans from Uganda and India, blended with Arabica beans.",
    extra: "The exceptionally dark roast is inspired by the traditional coffee culture of Naples.",
    source: "Nespresso Belgium and Nespresso Netherlands"
  },

  Ristretto: {
    name: "Ispirazione Ristretto Italiano",
    intensity: 10,
    taste: "Powerful and complex, balancing intense roasted flavours with subtle acidity.",
    notes: ["Cocoa", "Roasted notes", "Fruity notes"],
    cup: "Ristretto (25 ml) or Espresso (40 ml)",
    scores: [4, 3, 4, 4],
    milk: "Milk rounds out the blend and adds a creamy texture while preserving its contrasting flavours.",
    origin: "Brazilian and other South American and East African Arabica beans, combined with Robusta from southern India.",
    extra: "The Robusta beans undergo a longer roast to develop body and bitterness, while the Arabica beans are roasted more briefly to preserve acidity and fruity aromas.",
    source: "Nespresso Belgium and Nespresso Netherlands"
  }
};

// Display the recognised coffee

function showCoffee(className) {
  const coffee = coffees[className];
  const coffeeColors = {
  Stockholm: "#3E6F6C",
  Colombia: "#D28C96",
  Tokyo: "#7B8FC2",
  Napoli: "#A42A29",
  Ristretto: "#34393D",
  Joyeux: "#CEAE51"
};

document.getElementById("coffee-card").style.setProperty(
  "--coffee-color",
  coffeeColors[className]
);

  document.getElementById("coffee-name").textContent = coffee.name;

  const image = document.getElementById("coffee-image");
  image.src = "assets/" + className.toLowerCase() + ".png";
  image.alt = coffee.name + " capsule";

  document.getElementById("coffee-intensity").textContent =
    coffee.intensity + "/13";

  document.getElementById("intensity-meter").value =
    coffee.intensity;

  document.getElementById("coffee-cup").textContent = coffee.cup;
  document.getElementById("coffee-taste").textContent = coffee.taste;
  document.getElementById("coffee-notes").innerHTML =
  coffee.notes.map(note => `<li>${note}</li>`).join("");
  const milkText = document.getElementById("coffee-milk");
milkText.textContent = coffee.milk || "";
milkText.closest(".detail-section").hidden = !coffee.milk;
  document.getElementById("coffee-origin").textContent = coffee.origin;
  if (typeof window.showOriginGlobe === "function") {
  window.showOriginGlobe(className);
}
  document.getElementById("coffee-extra").textContent = coffee.extra;

  document.getElementById("coffee-source").textContent =
    "Coffee information: " + coffee.source;

  const scoreNames = [
    "Bitterness",
    "Acidity",
    "Roastiness",
    "Body"
  ];

  document.getElementById("coffee-scores").innerHTML =
    scoreNames.map((name, i) => `
      <div class="score-row">
        <span>${name}</span>
        <progress max="5" value="${coffee.scores[i]}"
                  aria-label="${name}"></progress>
        <span>${coffee.scores[i]}/5</span>
      </div>
    `).join("");

  scanScreen.hidden = true;
  resultScreen.hidden = false;
  document.body.classList.add("result-mode");

  startBtn.textContent = "Scan another capsule";
  startBtn.disabled = false;

  window.scrollTo(0, 0);
}

// Camera and recognition

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  webcam.srcObject = null;
}

function handleError(error) {
  console.error(error);
  stopCamera();

  labelContainer.textContent =
    "Unable to start scanning. Please try again.";

  startBtn.textContent = "Try again";
  startBtn.disabled = false;
}

async function startScan() {
  scanScreen.hidden = false;
  resultScreen.hidden = true;
  document.body.classList.remove("result-mode");

  window.scrollTo(0, 0);

  startBtn.disabled = true;
  startBtn.textContent = "Starting...";
  labelContainer.textContent = "Loading camera...";

  try {
    if (!model) {
      model = await tmImage.load(
        MODEL_URL + "model.json",
        MODEL_URL + "metadata.json"
      );
    }

    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { exact: "environment" } }
    });

    webcam.srcObject = stream;
    await webcam.play();

    startBtn.textContent = "Scanning...";

    let stableClass = null;
    let stableSince = 0;

    async function loop() {
      try {
        const predictions = await model.predict(webcam);

        const best = predictions.reduce((a, b) =>
          a.probability > b.probability ? a : b
        );

        if (
          coffees[best.className] &&
          best.probability >= CONFIDENCE_THRESHOLD
        ) {
          if (stableClass !== best.className) {
            stableClass = best.className;
            stableSince = performance.now();
          }

          labelContainer.textContent = "Hold steady...";

          if (performance.now() - stableSince >= STABLE_TIME) {
            stopCamera();
            showCoffee(best.className);
            return;
          }
        } else {
          stableClass = null;
          stableSince = 0;

          labelContainer.textContent =
            "Hold your capsule upright inside the outline.";
        }

        requestAnimationFrame(loop);

      } catch (error) {
        handleError(error);
      }
    }

    requestAnimationFrame(loop);

  } catch (error) {
    handleError(error);
  }
}

startBtn.addEventListener("click", startScan);

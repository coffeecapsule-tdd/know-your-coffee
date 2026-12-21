const startBtn = document.getElementById("start-btn");
const labelContainer = document.getElementById("label-container");
const webcam = document.getElementById("webcam");

const MODEL_URL = "./model/";
const CONFIDENCE_THRESHOLD = 0.80;
const STABLE_TIME = 1000;

let model;
let stream;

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
  labelContainer.textContent = "Unable to start scanning. Please try again.";
  startBtn.textContent = "Try again";
  startBtn.disabled = false;
}

async function startScan() {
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

        const isBackground =
          best.className.trim().toLowerCase() === "background";

        if (
          !isBackground &&
          best.probability >= CONFIDENCE_THRESHOLD
        ) {
          if (stableClass !== best.className) {
            stableClass = best.className;
            stableSince = performance.now();
          }

          labelContainer.textContent = "Hold steady...";

          if (performance.now() - stableSince >= STABLE_TIME) {
            stopCamera();

            labelContainer.textContent =
              "Recognised: " + best.className;

            startBtn.textContent = "Scan another capsule";
            startBtn.disabled = false;
            return;
          }
        } else {
          stableClass = null;
          stableSince = 0;
          labelContainer.textContent =
            "Position your capsule inside the frame.";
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

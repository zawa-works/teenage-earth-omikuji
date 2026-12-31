const frameInterval = 1000 / 30;
const referenceSpinDuration = 3500;
const referenceFullRotations = 2;
const spinLengthMultiplier = 2;
const revealDuration = 930;
const zoomInAt = 0.70;
const zoomOutBy = 0.18;
const publicAppUrl = "https://zawa-works.github.io/teenage-earth-omikuji/";
const app = document.querySelector("#app");
const globeScene = document.querySelector(".globe-scene");
const globeBody = document.querySelector(".globe-body");
const draw = document.querySelector("#draw");
const buttonText = document.querySelector("#buttonText");
const mapLink = document.querySelector("#mapLink");
const shareLink = document.querySelector("#shareLink");
const result = document.querySelector("#result");
const place = document.querySelector("#place");
const roman = document.querySelector("#roman");
const region = document.querySelector("#region");
const latitude = document.querySelector("#latitude");
const longitude = document.querySelector("#longitude");
const marker = document.querySelector("#marker");
const announcement = document.querySelector("#announcement");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

let position = { latitude: 22, longitude: 100 };
let zoom = 0;
let previousIndex = -1;
let renderGlobe;
let animation;
let frameRequest;
let lastFrame = -Infinity;
let redrawPending = false;

function forwardDegrees(value) {
  return (value % 360 + 360) % 360;
}

function readCoordinates() {
  const lon = forwardDegrees(position.longitude + 180) - 180;
  latitude.textContent = `${Math.abs(position.latitude).toFixed(2)}° ${position.latitude < 0 ? "S" : "N"}`;
  longitude.textContent = `${Math.abs(lon).toFixed(2)}° ${lon < 0 ? "W" : "E"}`;
}

function activate(label) {
  buttonText.textContent = label;
  draw.setAttribute("aria-disabled", "false");
}

function showResult(destination, time) {
  place.textContent = destination.name;
  place.style.setProperty("--name-width", Math.max(2.4, destination.name.length + 0.18));
  roman.textContent = destination.roman;
  region.textContent = destination.region;
  region.hidden = destination.name === destination.region;
  result.hidden = false;
  marker.hidden = false;
  const mapQuery = encodeURIComponent(`${destination.roman}, ${destination.region}`);
  mapLink.href = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
  mapLink.setAttribute("aria-label", `Google Mapsで${destination.name}（${destination.region}）を見る（新しいタブ）`);
  mapLink.hidden = false;
  const postText = [
    `地球を回したら、『${destination.name}』（${destination.region}）が当たった🌍`,
    "あなたはどの地名を引く？",
    "",
    new URL(`Results/${destination.id}.html`, publicAppUrl).href,
    "#思春期地名おみくじ",
    "制作：@zawa_works",
  ].join("\n");
  shareLink.href = `https://x.com/intent/tweet?text=${encodeURIComponent(postText)}`;
  shareLink.hidden = false;
  app.dataset.phase = "result";
  const spokenName = region.hidden ? destination.name : `${destination.region}の${destination.name}`;
  announcement.textContent = `今回の行き先は${spokenName}です。`;
  activate("もう一度引く");
  if (time !== undefined && !reducedMotion.matches) {
    animation = { start: time, kind: "reveal" };
    setTitleTravel();
    paintReveal(0);
  }
}

function setTitleTravel() {
  const titleBounds = place.getBoundingClientRect();
  const globeBounds = globeBody.getBoundingClientRect();
  const offset = Number(result.style.getPropertyValue("--title-offset"));
  const previousTravel = parseFloat(result.style.getPropertyValue("--title-travel")) || 0;
  const titleCenter = (titleBounds.top + titleBounds.bottom) / 2 - offset * previousTravel;
  const globeCenter = (globeBounds.top + globeBounds.bottom) / 2;
  result.style.setProperty("--title-travel", `${Math.max(0, globeCenter - titleCenter)}px`);
}

function paintReveal(progress) {
  const remaining = (1 - progress) ** 3;
  result.style.setProperty("--title-offset", String(remaining));
  result.style.setProperty("--title-opacity", String(smoothStep(progress / 0.13)));
  result.style.setProperty("--details-opacity", String(smoothStep((progress - 0.55) / 0.45)));
  marker.style.setProperty("--marker-scale", String(1 + 0.75 * remaining));
}

function clearReveal() {
  result.style.removeProperty("--title-travel");
  result.style.removeProperty("--title-offset");
  result.style.removeProperty("--title-opacity");
  result.style.removeProperty("--details-opacity");
  marker.style.removeProperty("--marker-scale");
}

function spinProgress(progress) {
  // Integrate a speed curve with acceleration, a short cruise and a longer brake.
  const acceleration = 0.13;
  const brakeAt = 0.40;
  const total = acceleration / 2 + (brakeAt - acceleration) + (1 - brakeAt) / 3;
  if (progress < acceleration) return progress ** 2 / (2 * acceleration * total);
  if (progress < brakeAt) return (progress - acceleration / 2) / total;
  const braking = (progress - brakeAt) / (1 - brakeAt);
  const distance = (1 - brakeAt) * (1 - (1 - braking) ** 3) / 3;
  return (brakeAt - acceleration / 2 + distance) / total;
}

function smoothStep(value) {
  const progress = Math.max(0, Math.min(1, value));
  return progress * progress * (3 - 2 * progress);
}

function renderFrame(time) {
  frameRequest = undefined;
  if (document.hidden) return;
  if (time - lastFrame < frameInterval) {
    requestFrame();
    return;
  }
  lastFrame = time;

  if (animation?.kind === "spin") {
    const { destination, duration, start, from, fromZoom, sweep } = animation;
    const skipMotion = reducedMotion.matches;
    const progress = skipMotion ? 1 : Math.min(1, (time - start) / duration);
    const eased = spinProgress(progress);
    const arc = Math.sin(Math.PI * eased) * 11;
    position = progress === 1 ? destination : {
      latitude: from.latitude + (destination.latitude - from.latitude) * eased + arc,
      longitude: from.longitude + sweep * eased,
    };
    const zoomOut = smoothStep(progress / zoomOutBy);
    const zoomIn = smoothStep((progress - zoomInAt) / (1 - zoomInAt));
    zoom = skipMotion ? 0 : fromZoom * (1 - zoomOut) + zoomIn;
    globeScene.style.setProperty("--zoom", String(zoom));
    renderGlobe(position);
    readCoordinates();
    redrawPending = false;
    if (progress === 1) {
      animation = undefined;
      showResult(destination, time);
    }
  } else if (animation?.kind === "reveal") {
    const progress = reducedMotion.matches ? 1 : Math.min(1, (time - animation.start) / revealDuration);
    if (progress === 1) {
      clearReveal();
      animation = undefined;
    } else {
      paintReveal(progress);
    }
  }

  if (redrawPending) {
    renderGlobe(position);
    redrawPending = false;
  }
  if (animation) requestFrame();
}

function requestFrame() {
  if (frameRequest === undefined && !document.hidden) {
    frameRequest = requestAnimationFrame(renderFrame);
  }
}

draw.addEventListener("click", () => {
  if (draw.getAttribute("aria-disabled") === "true") return;
  const poolSize = places.length - (previousIndex >= 0 ? 1 : 0);
  let index = Math.floor(Math.random() * poolSize);
  if (previousIndex >= 0 && index >= previousIndex) index++;
  previousIndex = index;
  const destination = places[index];
  const destinationAngle = forwardDegrees(destination.longitude - position.longitude);
  const referenceSweep = referenceFullRotations * 360 + destinationAngle;
  const sweepAtReferenceSpeed = referenceSweep * spinLengthMultiplier;
  // Round to a whole turn count, then scale time with distance to preserve speed.
  const fullRotations = Math.round((sweepAtReferenceSpeed - destinationAngle) / 360);
  const sweep = fullRotations * 360 + destinationAngle;
  const duration = referenceSpinDuration * sweep / referenceSweep;
  animation = {
    kind: "spin",
    from: position,
    fromZoom: zoom,
    start: performance.now(),
    destination,
    sweep,
    duration,
  };
  clearReveal();
  app.dataset.phase = "spinning";
  result.hidden = true;
  mapLink.hidden = true;
  shareLink.hidden = true;
  marker.hidden = true;
  buttonText.textContent = "地球を回しています…";
  draw.setAttribute("aria-disabled", "true");
  announcement.textContent = "地球を回しています。";
  requestFrame();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (frameRequest !== undefined) cancelAnimationFrame(frameRequest);
    frameRequest = undefined;
  } else if (animation || redrawPending) {
    requestFrame();
  }
});

function paintStars() {
  const canvas = document.querySelector("#stars");
  const context = canvas.getContext("2d");
  if (!context) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.scale(ratio, ratio);

  let seed = 41569;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const density = width * height;
  const count = Math.min(2300, Math.round(density / 1050));
  const starColors = ["213,225,255", "162,190,235", "255,218,176"];
  for (let i = 0; i < count; i++) {
    const x = random() * width;
    const y = random() * height;
    const brightness = random();
    const radius = 0.18 + brightness ** 5 * 0.99;
    const color = starColors[Math.floor(random() * starColors.length)];
    const opacity = 0.12 + random() ** 2 * (0.26 + brightness * 0.45);

    if (brightness > 0.979) {
      const glow = context.createRadialGradient(x, y, 0, x, y, 5);
      glow.addColorStop(0, `rgba(${color},${opacity * 0.55})`);
      glow.addColorStop(1, `rgba(${color},0)`);
      context.fillStyle = glow;
      context.fillRect(x - 5, y - 5, 10, 10);
    }

    context.fillStyle = `rgba(${color},${opacity})`;
    context.beginPath();
    context.arc(x, y, radius, 0, 2 * Math.PI);
    context.fill();
  }
}

document.querySelector("#placeCount").textContent = places.length;
paintStars();
window.addEventListener("resize", paintStars);

createGlobe(document.querySelector("#earth")).then((render) => {
  renderGlobe = render;
  const sharedIndex = places.findIndex((entry) => entry.id === document.documentElement.dataset.resultId);
  if (sharedIndex >= 0) {
    previousIndex = sharedIndex;
    position = places[sharedIndex];
    zoom = 1;
    globeScene.style.setProperty("--zoom", String(zoom));
    showResult(position);
  } else {
    app.dataset.phase = "ready";
    activate("おみくじを引く");
  }
  renderGlobe(position);
  readCoordinates();
  new ResizeObserver(() => {
    if (animation?.kind === "reveal") setTitleTravel();
    redrawPending = true;
    requestFrame();
  }).observe(globeScene);
}).catch((error) => {
  console.error(error);
  buttonText.textContent = "地球を読み込めませんでした";
  announcement.textContent = "地球を読み込めませんでした。ページを開き直してください。";
});

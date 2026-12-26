const globeRadius = 0.97;
const radians = Math.PI / 180;

function globeBasis(latitude, longitude) {
  const lat = latitude * radians;
  const lon = longitude * radians;
  const sinLat = Math.sin(lat);
  const cosLat = Math.cos(lat);
  const sinLon = Math.sin(lon);
  const cosLon = Math.cos(lon);
  const east = [-sinLon, 0, cosLon];
  const north = [-sinLat * cosLon, cosLat, -sinLat * sinLon];
  const forward = [cosLat * cosLon, sinLat, cosLat * sinLon];
  const tilt = 13 * radians;
  const sinTilt = Math.sin(tilt);
  const cosTilt = Math.cos(tilt);
  return [
    ...east.map((value, i) => value * cosTilt + north[i] * sinTilt),
    ...north.map((value, i) => value * cosTilt - east[i] * sinTilt),
    ...forward,
  ];
}

function webglGlobe(canvas, image) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: false });
  if (!gl) return null;

  function shader(kind, source) {
    const compiled = gl.createShader(kind);
    gl.shaderSource(compiled, source);
    gl.compileShader(compiled);
    if (!gl.getShaderParameter(compiled, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(compiled));
    }
    return compiled;
  }

  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, `
    attribute vec2 position;
    varying vec2 disk;
    void main() {
      disk = position;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 disk;
    uniform sampler2D earth;
    uniform mat3 basis;
    uniform float pixel;
    const float PI = 3.14159265359;
    const float radius = ${globeRadius};

    void main() {
      vec2 xy = disk / radius;
      float radial = length(xy);
      if (radial > 1.0 + pixel) discard;

      // An orthographic ray at xy hits the front of the unit sphere at z.
      float z = sqrt(max(0.0, 1.0 - dot(xy, xy)));
      vec3 surface = basis * vec3(xy, z);
      float v = 0.5 - asin(clamp(surface.y, -1.0, 1.0)) / PI;
      float u = 0.5 + atan(surface.z, surface.x) / (2.0 * PI);
      float uAcrossDateLine = 1.0 + atan(-surface.z, -surface.x) / (2.0 * PI);
      // The two equivalent coordinates wrap at opposite meridians.
      // Sample the one with continuous derivatives on this side of Earth.
      vec3 mapColor = mix(texture2D(earth, vec2(u, v)).rgb,
                          texture2D(earth, vec2(uAcrossDateLine, v)).rgb,
                          step(surface.x, 0.0));
      float daylight = max(0.0, dot(vec3(xy, z), vec3(-0.56, 0.46, 0.688)));
      float rim = pow(1.0 - z, 3.0) * (0.36 + 0.70 * daylight);
      float shade = 0.20 + 0.89 * pow(daylight, 0.78);
      vec3 haze = vec3(0.040, 0.096, 0.158) * (0.33 + 0.55 * daylight);
      vec3 color = mapColor * shade + haze + vec3(0.21, 0.57, 0.89) * rim;
      float alpha = 1.0 - smoothstep(1.0 - pixel, 1.0 + pixel, radial);
      gl_FragColor = vec4(color, alpha);
    }
  `));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));

  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(position);

  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(gl.getUniformLocation(program, "earth"), 0);
  const basisLocation = gl.getUniformLocation(program, "basis");
  const pixelLocation = gl.getUniformLocation(program, "pixel");

  return {
    maxSize: 1130,
    render(size, basis) {
      gl.viewport(0, 0, size, size);
      gl.uniform1f(pixelLocation, 1.6 / size);
      gl.uniformMatrix3fv(basisLocation, false, basis);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

function softwareGlobe(canvas, image) {
  const context = canvas.getContext("2d");
  const mapCanvas = document.createElement("canvas");
  const mapWidth = mapCanvas.width = image.naturalWidth;
  const mapHeight = mapCanvas.height = image.naturalHeight;
  const mapContext = mapCanvas.getContext("2d", { willReadFrequently: true });
  mapContext.drawImage(image, 0, 0);
  const map = mapContext.getImageData(0, 0, mapWidth, mapHeight).data;
  let frame;
  let surface;

  function prepare(size) {
    frame = context.createImageData(size, size);
    surface = [];
    const radius = size * globeRadius * 0.5;
    for (let row = 0; row < size; row++) {
      const y = (size * 0.5 - row - 0.5) / radius;
      for (let col = 0; col < size; col++) {
        const x = (col + 0.5 - size * 0.5) / radius;
        const distance = x * x + y * y;
        if (distance >= 1) continue;
        const z = Math.sqrt(1 - distance);
        const sun = Math.max(0, -0.56 * x + 0.46 * y + 0.688 * z);
        const rim = (1 - z) ** 3 * (0.36 + 0.70 * sun);
        const shade = 0.20 + 0.89 * sun ** 0.78;
        const haze = 0.33 + 0.55 * sun;
        const pixel = (row * size + col) * 4;
        frame.data[pixel + 3] = Math.min(255, (1 - distance) * radius * 160);
        surface.push(pixel, x, y, z, shade, 10.2 * haze + 53.55 * rim,
          24.48 * haze + 145.35 * rim, 40.29 * haze + 226.95 * rim);
      }
    }
    surface = Float32Array.from(surface);
  }

  return {
    maxSize: 410,
    render(size, basis) {
      if (frame?.width !== size) prepare(size);
      const [ex, ey, ez, nx, ny, nz, fx, fy, fz] = basis;
      const pixels = frame.data;
      for (let i = 0; i < surface.length; i += 8) {
        const pixel = surface[i];
        const x = surface[i + 1];
        const y = surface[i + 2];
        const z = surface[i + 3];
        const worldX = x * ex + y * nx + z * fx;
        const worldY = x * ey + y * ny + z * fy;
        const worldZ = x * ez + y * nz + z * fz;
        const u = Math.atan2(worldZ, worldX) / (2 * Math.PI) + 0.5;
        const v = 0.5 - Math.asin(Math.max(-1, Math.min(1, worldY))) / Math.PI;
        const col = Math.floor(u * mapWidth) % mapWidth;
        const row = Math.min(mapHeight - 1, Math.floor(v * mapHeight));
        const offset = (row * mapWidth + col) * 4;
        const shade = surface[i + 4];
        pixels[pixel] = map[offset] * shade + surface[i + 5];
        pixels[pixel + 1] = map[offset + 1] * shade + surface[i + 6];
        pixels[pixel + 2] = map[offset + 2] * shade + surface[i + 7];
      }
      context.putImageData(frame, 0, 0);
    },
  };
}

async function createGlobe(canvas) {
  const image = new Image();
  image.src = earthTexture;
  await image.decode();

  let renderer;
  let lastPosition;
  const render = (position) => {
    lastPosition = position;
    const ratio = Math.min(1.9, window.devicePixelRatio || 1);
    const size = Math.max(1, Math.min(renderer.maxSize, Math.round(canvas.clientWidth * ratio)));
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    renderer.render(size, globeBasis(position.latitude, position.longitude));
  };

  function useSoftware() {
    // A canvas cannot switch context types after WebGL has been initialized.
    const replacement = canvas.cloneNode(false);
    canvas.replaceWith(replacement);
    canvas = replacement;
    renderer = softwareGlobe(canvas, image);
    if (lastPosition) render(lastPosition);
  }

  try {
    renderer = webglGlobe(canvas, image);
  } catch (error) {
    console.warn("WebGL initialization failed", error);
  }
  if (renderer) {
    canvas.addEventListener("webglcontextlost", useSoftware, { once: true });
  } else {
    useSoftware();
  }
  return render;
}

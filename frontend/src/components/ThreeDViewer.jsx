import { OrbitControls, useTexture } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { DoubleSide, LinearFilter, SRGBColorSpace } from "three";

function intensityFromRgba(r, g, b) {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function smoothField(values, size, radius = 1) {
  const out = new Float32Array(values.length);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let sum = 0;
      let count = 0;

      for (let dy = -radius; dy <= radius; dy += 1) {
        const yy = y + dy;
        if (yy < 0 || yy >= size) {
          continue;
        }

        for (let dx = -radius; dx <= radius; dx += 1) {
          const xx = x + dx;
          if (xx < 0 || xx >= size) {
            continue;
          }

          sum += values[yy * size + xx];
          count += 1;
        }
      }

      out[y * size + x] = count > 0 ? sum / count : values[y * size + x];
    }
  }

  return out;
}

function findBrainBounds(grayscale, width, height, startX, endX, threshold) {
  let minX = endX;
  let maxX = startX;
  let minY = height;
  let maxY = 0;
  let count = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = startX; x < endX; x += 1) {
      const value = grayscale[y * width + x];
      if (value < threshold) {
        continue;
      }

      count += 1;
      if (x < minX) {
        minX = x;
      }
      if (x > maxX) {
        maxX = x;
      }
      if (y < minY) {
        minY = y;
      }
      if (y > maxY) {
        maxY = y;
      }
    }
  }

  if (count < 50 || maxX <= minX || maxY <= minY) {
    const centerX = (startX + endX) / 2;
    return {
      minX: centerX - (endX - startX) * 0.36,
      maxX: centerX + (endX - startX) * 0.36,
      minY: height * 0.14,
      maxY: height * 0.86,
    };
  }

  return { minX, maxX, minY, maxY };
}

function buildHemisphereTextureSet(sourceCanvas, bounds, overlayMode) {
  const outputSize = 256;
  const source = document.createElement("canvas");
  source.width = outputSize;
  source.height = outputSize;

  const ctx = source.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return null;
  }

  const cropWidth = Math.max(8, bounds.maxX - bounds.minX);
  const cropHeight = Math.max(8, bounds.maxY - bounds.minY);

  ctx.drawImage(
    sourceCanvas,
    bounds.minX,
    bounds.minY,
    cropWidth,
    cropHeight,
    0,
    0,
    outputSize,
    outputSize
  );

  const image = ctx.getImageData(0, 0, outputSize, outputSize);
  const { data } = image;
  const total = outputSize * outputSize;
  const normalizedValues = new Float32Array(total);

  let minValue = 1;
  let maxValue = 0;
  for (let i = 0; i < total; i += 1) {
    const idx = i * 4;
    const value = intensityFromRgba(data[idx], data[idx + 1], data[idx + 2]);
    if (value > 0.08) {
      if (value < minValue) {
        minValue = value;
      }
      if (value > maxValue) {
        maxValue = value;
      }
    }
  }

  if (maxValue <= minValue) {
    minValue = 0;
    maxValue = 1;
  }

  const range = maxValue - minValue;
  for (let i = 0; i < total; i += 1) {
    const idx = i * 4;
    const value = intensityFromRgba(data[idx], data[idx + 1], data[idx + 2]);
    normalizedValues[i] = clamp((value - minValue) / range);
  }

  const smoothValues = smoothField(normalizedValues, outputSize, 2);

  const colorCanvas = document.createElement("canvas");
  const dispCanvas = document.createElement("canvas");
  const alphaCanvas = document.createElement("canvas");
  [colorCanvas, dispCanvas, alphaCanvas].forEach((canvas) => {
    canvas.width = outputSize;
    canvas.height = outputSize;
  });

  const colorCtx = colorCanvas.getContext("2d");
  const dispCtx = dispCanvas.getContext("2d");
  const alphaCtx = alphaCanvas.getContext("2d");
  if (!colorCtx || !dispCtx || !alphaCtx) {
    return null;
  }

  const colorImage = colorCtx.createImageData(outputSize, outputSize);
  const dispImage = dispCtx.createImageData(outputSize, outputSize);
  const alphaImage = alphaCtx.createImageData(outputSize, outputSize);

  for (let y = 0; y < outputSize; y += 1) {
    for (let x = 0; x < outputSize; x += 1) {
      const i = y * outputSize + x;
      const idx = i * 4;

      const ux = (x / (outputSize - 1) - 0.5) * 2;
      const uy = (y / (outputSize - 1) - 0.5) * 2;
      const ellipse = ux * ux * 0.86 + uy * uy * 1.05;

      const normalized = smoothValues[i];
      const enhanced = Math.pow(normalized, 0.9);
      const maskBase = clamp((enhanced - 0.02) / 0.45);
      const edgeSoft = clamp((1.08 - ellipse) / 0.3);
      const mask = maskBase * edgeSoft;
      const disp = Math.pow(enhanced, 1.4) * mask;

      const srcR = data[idx] / 255;
      const srcG = data[idx + 1] / 255;
      const srcB = data[idx + 2] / 255;

      let outR;
      let outG;
      let outB;

      if (overlayMode) {
        outR = clamp(srcR * 0.62 + enhanced * 0.52);
        outG = clamp(srcG * 0.72 + enhanced * 0.46);
        outB = clamp(srcB * 0.82 + enhanced * 0.42);
      } else {
        outR = clamp(srcR * 0.9 + enhanced * 0.34);
        outG = clamp(srcG * 1.08 + enhanced * 0.42);
        outB = clamp(srcB * 1.25 + enhanced * 0.5);
      }

      colorImage.data[idx] = Math.round(outR * 255);
      colorImage.data[idx + 1] = Math.round(outG * 255);
      colorImage.data[idx + 2] = Math.round(outB * 255);
      colorImage.data[idx + 3] = Math.round(mask * 255);

      const dispByte = Math.round(clamp(disp) * 255);
      dispImage.data[idx] = dispByte;
      dispImage.data[idx + 1] = dispByte;
      dispImage.data[idx + 2] = dispByte;
      dispImage.data[idx + 3] = 255;

      const alphaByte = Math.round(clamp(mask) * 255);
      alphaImage.data[idx] = alphaByte;
      alphaImage.data[idx + 1] = alphaByte;
      alphaImage.data[idx + 2] = alphaByte;
      alphaImage.data[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImage, 0, 0);
  dispCtx.putImageData(dispImage, 0, 0);
  alphaCtx.putImageData(alphaImage, 0, 0);

  return {
    colorUrl: colorCanvas.toDataURL("image/png"),
    dispUrl: dispCanvas.toDataURL("image/png"),
    alphaUrl: alphaCanvas.toDataURL("image/png"),
  };
}

function HemisphereSurface({ colorTexture, dispTexture, alphaTexture, side, overlayMask }) {
  const centerX = side < 0 ? -0.98 : 0.98;

  return (
    <group position={[centerX, 0, 0]}>
      <mesh rotation={[0, side < 0 ? -0.03 : 0.03, 0]}>
        <planeGeometry args={[1.76, 2.06, 24, 28]} />
        <meshStandardMaterial
          map={colorTexture}
          alphaMap={alphaTexture}
          side={DoubleSide}
          color={overlayMask ? "#d3e2f5" : "#87c7ff"}
          opacity={overlayMask ? 0.74 : 0.78}
          transparent
          alphaTest={0.07}
          metalness={0.02}
          roughness={0.7}
        />
      </mesh>

      <mesh rotation={[0, side < 0 ? -0.03 : 0.03, 0]}>
        <planeGeometry args={[1.76, 2.06, 170, 210]} />
        <meshPhysicalMaterial
          map={colorTexture}
          displacementMap={dispTexture}
          alphaMap={alphaTexture}
          displacementScale={overlayMask ? 0.19 : 0.16}
          displacementBias={overlayMask ? -0.012 : -0.01}
          side={DoubleSide}
          metalness={0.04}
          roughness={0.44}
          clearcoat={0.18}
          clearcoatRoughness={0.31}
          emissive={overlayMask ? "#173052" : "#185ca2"}
          emissiveIntensity={overlayMask ? 0.14 : 0.21}
          transparent
          alphaTest={0.12}
        />
      </mesh>
    </group>
  );
}

function ReconstructedBrain({ maps, overlayMask }) {
  const groupRef = useRef(null);
  const textureSources = useMemo(
    () => ({
      leftColor: maps.left.colorUrl,
      leftDisp: maps.left.dispUrl,
      leftAlpha: maps.left.alphaUrl,
      rightColor: maps.right.colorUrl,
      rightDisp: maps.right.dispUrl,
      rightAlpha: maps.right.alphaUrl,
    }),
    [maps]
  );
  const textures = useTexture(textureSources);

  useEffect(() => {
    [textures.leftColor, textures.rightColor].forEach((texture) => {
      texture.colorSpace = SRGBColorSpace;
      texture.minFilter = LinearFilter;
      texture.magFilter = LinearFilter;
      texture.needsUpdate = true;
    });

    [textures.leftDisp, textures.leftAlpha, textures.rightDisp, textures.rightAlpha].forEach((texture) => {
      texture.minFilter = LinearFilter;
      texture.magFilter = LinearFilter;
      texture.needsUpdate = true;
    });
  }, [textures]);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y += 0.0007;
    }
  });

  return (
    <group ref={groupRef} rotation={[-0.03, 0.18, 0]}>
      <HemisphereSurface
        colorTexture={textures.leftColor}
        dispTexture={textures.leftDisp}
        alphaTexture={textures.leftAlpha}
        side={-1}
        overlayMask={overlayMask}
      />
      <HemisphereSurface
        colorTexture={textures.rightColor}
        dispTexture={textures.rightDisp}
        alphaTexture={textures.rightAlpha}
        side={1}
        overlayMask={overlayMask}
      />
    </group>
  );
}

function ThreeDViewer({ enabled, slices, fallbackImage, overlayMaskSource, isImageInput }) {
  const [overlayMask, setOverlayMask] = useState(false);
  const [surfaceMaps, setSurfaceMaps] = useState(null);
  const [loading, setLoading] = useState(false);

  const volumeSource = fallbackImage || slices?.axial || null;
  const maskSource = overlayMaskSource || volumeSource;
  const activeSource = overlayMask ? maskSource : volumeSource;

  useEffect(() => {
    if (!enabled || !activeSource) {
      setSurfaceMaps(null);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) {
        return;
      }

      const canvas = document.createElement("canvas");
      const maxDim = 560;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      canvas.width = Math.max(32, Math.floor(img.width * scale));
      canvas.height = Math.max(32, Math.floor(img.height * scale));

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) {
        setSurfaceMaps(null);
        setLoading(false);
        return;
      }

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const grayscale = new Float32Array(canvas.width * canvas.height);
      for (let i = 0; i < canvas.width * canvas.height; i += 1) {
        const idx = i * 4;
        grayscale[i] = intensityFromRgba(image.data[idx], image.data[idx + 1], image.data[idx + 2]);
      }

      const threshold = 0.14;
      const half = Math.floor(canvas.width / 2);
      const leftBounds = findBrainBounds(grayscale, canvas.width, canvas.height, 0, half, threshold);
      const rightBounds = findBrainBounds(grayscale, canvas.width, canvas.height, half, canvas.width, threshold);

      const leftMap = buildHemisphereTextureSet(canvas, leftBounds, overlayMask);
      const rightMap = buildHemisphereTextureSet(canvas, rightBounds, overlayMask);

      if (!cancelled) {
        if (leftMap && rightMap) {
          setSurfaceMaps({ left: leftMap, right: rightMap });
        } else {
          setSurfaceMaps(null);
        }
        setLoading(false);
      }
    };

    img.onerror = () => {
      if (!cancelled) {
        setSurfaceMaps(null);
        setLoading(false);
      }
    };

    img.src = activeSource;

    return () => {
      cancelled = true;
    };
  }, [enabled, activeSource, overlayMask]);

  if (!enabled) {
    return (
      <div className="placeholder">
        3D preview disabled. Enable it to inspect the reconstruction.
      </div>
    );
  }

  if (!volumeSource) {
    return <p className="placeholder">No output slice assets available for 3D rendering.</p>;
  }

  return (
    <div>
      <div className="actions-row" style={{ justifyContent: "space-between", marginBottom: "8px" }}>
        <div>
          <h4 style={{ margin: 0, fontSize: "1.05rem" }}>3D Reconstruction</h4>
          <p className="text-muted" style={{ marginTop: "2px" }}>
            {isImageInput ? "Segmentation skipped for image-only input" : "Slice-based reconstruction from processed outputs"}
          </p>
        </div>

        <label style={{ display: "flex", gap: "8px", alignItems: "center", color: "#a9b8cc" }}>
          <input type="checkbox" checked={overlayMask} onChange={(event) => setOverlayMask(event.target.checked)} />
          Overlay Mask
        </label>
      </div>

      <div style={{ height: "420px", borderRadius: "12px", overflow: "hidden", border: "1px solid #1C2333" }}>
        <Canvas camera={{ position: [0, 0.04, 4.6], fov: 34 }}>
          <ambientLight intensity={0.46} />
          <directionalLight position={[2.5, 2.4, 2.8]} intensity={0.98} color="#ebf5ff" />
          <pointLight position={[-2.0, -1.1, -1.6]} intensity={0.32} color="#61b6ff" />
          {surfaceMaps ? <ReconstructedBrain maps={surfaceMaps} overlayMask={overlayMask} /> : null}
          <OrbitControls enablePan={false} minDistance={2.5} maxDistance={6.9} />
        </Canvas>
      </div>

      {loading ? (
        <p className="slice-caption">Building 3D reconstruction...</p>
      ) : (
        <p className="slice-caption">Interactive 3D reconstruction from scan outputs.</p>
      )}
    </div>
  );
}

export default ThreeDViewer;

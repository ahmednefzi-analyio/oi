'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

interface MediaPipeResults {
  image: HTMLVideoElement;
  multiHandLandmarks?: HandLandmark[][];
}

export default function ThreeScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [gestureEnabled, setGestureEnabled] = useState(false);
  const [currentModel, setCurrentModel] = useState<string>('cube');
  const [backgroundColor, setBackgroundColor] = useState('#1a1a2e');
  const [modelColor, setModelColor] = useState('#00d9ff');
  const [lightingMode, setLightingMode] = useState<'ambient' | 'directional' | 'point'>('directional');
  const [uploadedModel, setUploadedModel] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [gestureStatus, setGestureStatus] = useState<string>('');
  const [controlMode, setControlMode] = useState<'mouse' | 'gesture'>('mouse');
  
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const currentObjectRef = useRef<THREE.Object3D | null>(null);
  const handsRef = useRef<unknown | null>(null);
  const cameraUtilsRef = useRef<unknown | null>(null);
  const lightsRef = useRef<{
    ambient?: THREE.AmbientLight;
    directional?: THREE.DirectionalLight;
    point?: THREE.PointLight;
  }>({});
  
  const previousHandPositionRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const gestureStateRef = useRef<{
    isPinching: boolean;
    isRotating: boolean;
    initialScale: number;
    initialRotation: THREE.Euler | null;
  }>({
    isPinching: false,
    isRotating: false,
    initialScale: 1,
    initialRotation: null,
  });

  const setupLighting = useCallback((scene: THREE.Scene) => {
    Object.values(lightsRef.current).forEach(light => {
      if (light) scene.remove(light);
    });
    lightsRef.current = {};

    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambient);
    lightsRef.current.ambient = ambient;

    if (lightingMode === 'directional') {
      const directional = new THREE.DirectionalLight(0xffffff, 0.8);
      directional.position.set(5, 5, 5);
      directional.castShadow = true;
      directional.shadow.mapSize.width = 2048;
      directional.shadow.mapSize.height = 2048;
      scene.add(directional);
      lightsRef.current.directional = directional;
    } else if (lightingMode === 'point') {
      const point = new THREE.PointLight(0xffffff, 1, 100);
      point.position.set(0, 5, 5);
      point.castShadow = true;
      scene.add(point);
      lightsRef.current.point = point;
    }
  }, [lightingMode]);

  const addModel = useCallback((modelType: string, scene: THREE.Scene) => {
    if (currentObjectRef.current) {
      scene.remove(currentObjectRef.current);
    }

    let geometry: THREE.BufferGeometry;
    const material = new THREE.MeshStandardMaterial({
      color: modelColor,
      metalness: 0.3,
      roughness: 0.4,
    });

    switch (modelType) {
      case 'cube':
        geometry = new THREE.BoxGeometry(2, 2, 2);
        break;
      case 'sphere':
        geometry = new THREE.SphereGeometry(1.5, 32, 32);
        break;
      case 'torus':
        geometry = new THREE.TorusGeometry(1.2, 0.4, 16, 100);
        break;
      case 'cone':
        geometry = new THREE.ConeGeometry(1, 2, 32);
        break;
      case 'cylinder':
        geometry = new THREE.CylinderGeometry(1, 1, 2, 32);
        break;
      case 'dodecahedron':
        geometry = new THREE.DodecahedronGeometry(1.5);
        break;
      default:
        geometry = new THREE.BoxGeometry(2, 2, 2);
    }

    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    currentObjectRef.current = mesh;
  }, [modelColor]);

  useEffect(() => {
    const scripts = [
      'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js',
    ];

    const loadedScripts: HTMLScriptElement[] = [];

    scripts.forEach((src) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      document.head.appendChild(script);
      loadedScripts.push(script);
    });

    return () => {
      loadedScripts.forEach((script) => {
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      });
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 5;
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.screenSpacePanning = false;
    controls.minDistance = 2;
    controls.maxDistance = 10;
    controlsRef.current = controls;

    const gridHelper = new THREE.GridHelper(10, 10, 0x444444, 0x222222);
    scene.add(gridHelper);

    setupLighting(scene);
    addModel('cube', scene);

    const animate = () => {
      requestAnimationFrame(animate);
      
      if (controlsRef.current) {
        controlsRef.current.update();
      }
      
      if (currentObjectRef.current && controlMode === 'mouse') {
        currentObjectRef.current.rotation.y += 0.005;
      }
      
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!cameraRef.current || !rendererRef.current) return;
      
      cameraRef.current.aspect = window.innerWidth / window.innerHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!currentObjectRef.current) return;
      
      const speed = 0.1;
      const rotationSpeed = 0.1;
      
      switch (e.key) {
        case 'ArrowUp':
          currentObjectRef.current.position.y += speed;
          break;
        case 'ArrowDown':
          currentObjectRef.current.position.y -= speed;
          break;
        case 'ArrowLeft':
          currentObjectRef.current.position.x -= speed;
          break;
        case 'ArrowRight':
          currentObjectRef.current.position.x += speed;
          break;
        case 'q':
          currentObjectRef.current.rotation.y -= rotationSpeed;
          break;
        case 'e':
          currentObjectRef.current.rotation.y += rotationSpeed;
          break;
        case 'w':
          currentObjectRef.current.rotation.x -= rotationSpeed;
          break;
        case 's':
          currentObjectRef.current.rotation.x += rotationSpeed;
          break;
        case '+':
        case '=':
          currentObjectRef.current.scale.multiplyScalar(1.1);
          break;
        case '-':
        case '_':
          currentObjectRef.current.scale.multiplyScalar(0.9);
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      
      if (handsRef.current && typeof (handsRef.current as {close?: () => void}).close === 'function') {
        (handsRef.current as {close: () => void}).close();
      }
      
      if (cameraUtilsRef.current && typeof (cameraUtilsRef.current as {stop?: () => void}).stop === 'function') {
        (cameraUtilsRef.current as {stop: () => void}).stop();
      }
      
      if (container && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      
      renderer.dispose();
    };
  }, [controlMode, setupLighting, addModel]);

  useEffect(() => {
    if (sceneRef.current) {
      setupLighting(sceneRef.current);
    }
  }, [lightingMode, setupLighting]);

  useEffect(() => {
    if (sceneRef.current && !uploadedModel) {
      addModel(currentModel, sceneRef.current);
    }
  }, [currentModel, uploadedModel, addModel]);

  useEffect(() => {
    if (currentObjectRef.current && currentObjectRef.current instanceof THREE.Mesh) {
      const material = currentObjectRef.current.material as THREE.MeshStandardMaterial;
      material.color.set(modelColor);
    }
  }, [modelColor]);

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(backgroundColor);
    }
  }, [backgroundColor]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    if (fileExtension !== 'glb' && fileExtension !== 'gltf') {
      alert('Please upload a GLB or GLTF file');
      return;
    }

    const url = URL.createObjectURL(file);
    setUploadedModel(url);

    if (!sceneRef.current) return;

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (currentObjectRef.current && sceneRef.current) {
          sceneRef.current.remove(currentObjectRef.current);
        }

        const model = gltf.scene;
        
        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 3 / maxDim;
        
        model.scale.setScalar(scale);
        model.position.sub(center.multiplyScalar(scale));

        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        sceneRef.current?.add(model);
        currentObjectRef.current = model;
      },
      undefined,
      (error) => {
        console.error('Error loading model:', error);
        alert('Error loading model. Please try another file.');
      }
    );
  };

  const drawHandLandmarks = useCallback((ctx: CanvasRenderingContext2D, landmarks: HandLandmark[]) => {
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [0, 9], [9, 10], [10, 11], [11, 12],
      [0, 13], [13, 14], [14, 15], [15, 16],
      [0, 17], [17, 18], [18, 19], [19, 20],
      [5, 9], [9, 13], [13, 17],
    ];

    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth = 2;

    connections.forEach(([start, end]) => {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];
      
      ctx.beginPath();
      ctx.moveTo(startPoint.x * canvasRef.current!.width, startPoint.y * canvasRef.current!.height);
      ctx.lineTo(endPoint.x * canvasRef.current!.width, endPoint.y * canvasRef.current!.height);
      ctx.stroke();
    });

    ctx.fillStyle = '#ff006e';
    landmarks.forEach((landmark) => {
      ctx.beginPath();
      ctx.arc(
        landmark.x * canvasRef.current!.width,
        landmark.y * canvasRef.current!.height,
        5,
        0,
        2 * Math.PI
      );
      ctx.fill();
    });
  }, []);

  const processGestures = useCallback((landmarks: HandLandmark[]) => {
    if (!currentObjectRef.current) return;

    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const middleTip = landmarks[12];
    const wrist = landmarks[0];
    const indexMcp = landmarks[5];

    const palmX = (wrist.x + indexMcp.x) / 2;
    const palmY = (wrist.y + indexMcp.y) / 2;
    const palmZ = (wrist.z + indexMcp.z) / 2;

    const pinchDistance = Math.sqrt(
      Math.pow(thumbTip.x - indexTip.x, 2) +
      Math.pow(thumbTip.y - indexTip.y, 2) +
      Math.pow(thumbTip.z - indexTip.z, 2)
    );

    const isPinching = pinchDistance < 0.05;

    const indexMiddleDistance = Math.sqrt(
      Math.pow(indexTip.x - middleTip.x, 2) +
      Math.pow(indexTip.y - middleTip.y, 2)
    );
    const isRotating = indexMiddleDistance < 0.08;

    if (isPinching && !gestureStateRef.current.isPinching) {
      gestureStateRef.current.isPinching = true;
      gestureStateRef.current.initialScale = currentObjectRef.current.scale.x;
      previousHandPositionRef.current = { x: palmX, y: palmY, z: palmZ };
      setGestureStatus('Pinch detected - Move hand forward/back to scale');
    } else if (isPinching && previousHandPositionRef.current) {
      const deltaZ = palmZ - previousHandPositionRef.current.z;
      const scaleFactor = 1 + deltaZ * 5;
      const newScale = gestureStateRef.current.initialScale * scaleFactor;
      
      currentObjectRef.current.scale.setScalar(Math.max(0.1, Math.min(5, newScale)));
      setGestureStatus(`Scaling: ${newScale.toFixed(2)}x`);
    } else if (!isPinching && gestureStateRef.current.isPinching) {
      gestureStateRef.current.isPinching = false;
      gestureStateRef.current.initialScale = currentObjectRef.current.scale.x;
    }

    if (isRotating && !isPinching) {
      if (previousHandPositionRef.current) {
        const deltaX = palmX - previousHandPositionRef.current.x;
        const deltaY = palmY - previousHandPositionRef.current.y;
        
        currentObjectRef.current.rotation.y += deltaX * 5;
        currentObjectRef.current.rotation.x += deltaY * 5;
        
        setGestureStatus('Rotating object');
      }
      previousHandPositionRef.current = { x: palmX, y: palmY, z: palmZ };
    } else if (!isPinching && !isRotating) {
      if (previousHandPositionRef.current) {
        const deltaX = (palmX - previousHandPositionRef.current.x) * 10;
        const deltaY = (palmY - previousHandPositionRef.current.y) * -10;
        
        currentObjectRef.current.position.x += deltaX;
        currentObjectRef.current.position.y += deltaY;
        
        setGestureStatus('Moving object');
      }
      previousHandPositionRef.current = { x: palmX, y: palmY, z: palmZ };
    }
  }, []);

  const onHandsResults = useCallback((results: MediaPipeResults) => {
    if (!canvasRef.current || !currentObjectRef.current) return;

    const canvasCtx = canvasRef.current.getContext('2d');
    if (!canvasCtx) return;

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    
    if (results.image) {
      canvasCtx.translate(canvasRef.current.width, 0);
      canvasCtx.scale(-1, 1);
      canvasCtx.drawImage(results.image, 0, 0, canvasRef.current.width, canvasRef.current.height);
      canvasCtx.setTransform(1, 0, 0, 1, 0, 0);
    }

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const landmarks = results.multiHandLandmarks[0];
      
      drawHandLandmarks(canvasCtx, landmarks);
      processGestures(landmarks);
    } else {
      previousHandPositionRef.current = null;
      gestureStateRef.current.isPinching = false;
      gestureStateRef.current.isRotating = false;
      setGestureStatus('No hand detected');
    }

    canvasCtx.restore();
  }, [drawHandLandmarks, processGestures]);

  const initializeGestureDetection = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    try {
      if (typeof window === 'undefined' || !(window as unknown as Record<string, unknown>).Hands) {
        alert('MediaPipe is still loading. Please try again in a moment.');
        return;
      }

      const HandsConstructor = (window as unknown as {Hands: new (config: {locateFile: (file: string) => string}) => {
        setOptions: (options: Record<string, unknown>) => void;
        onResults: (callback: (results: MediaPipeResults) => void) => void;
        send: (config: {image: HTMLVideoElement}) => Promise<void>;
      }}).Hands;
      
      const CameraConstructor = (window as unknown as {Camera: new (video: HTMLVideoElement, config: {
        onFrame: () => Promise<void>;
        width: number;
        height: number;
      }) => {start: () => void}}).Camera;

      const hands = new HandsConstructor({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        },
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      hands.onResults(onHandsResults);
      handsRef.current = hands;

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      const video = videoRef.current;
      video.srcObject = stream;
      
      await new Promise((resolve) => {
        video.onloadedmetadata = resolve;
      });

      const camera = new CameraConstructor(video, {
        onFrame: async () => {
          if (handsRef.current) {
            await (handsRef.current as {send: (config: {image: HTMLVideoElement}) => Promise<void>}).send({ image: video });
          }
        },
        width: 1280,
        height: 720,
      });
      
      camera.start();
      cameraUtilsRef.current = camera;
      
      setGestureEnabled(true);
      setControlMode('gesture');
      setGestureStatus('Gesture detection active');
    } catch (error) {
      console.error('Error initializing gesture detection:', error);
      alert('Error accessing camera. Please ensure camera permissions are granted.');
      setGestureStatus('Error: Camera access denied');
    }
  };

  const stopGestureDetection = () => {
    if (handsRef.current && typeof (handsRef.current as {close?: () => void}).close === 'function') {
      (handsRef.current as {close: () => void}).close();
      handsRef.current = null;
    }
    
    if (cameraUtilsRef.current && typeof (cameraUtilsRef.current as {stop?: () => void}).stop === 'function') {
      (cameraUtilsRef.current as {stop: () => void}).stop();
      cameraUtilsRef.current = null;
    }
    
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    
    setGestureEnabled(false);
    setControlMode('mouse');
    setGestureStatus('');
  };

  const resetModel = () => {
    if (currentObjectRef.current) {
      currentObjectRef.current.position.set(0, 0, 0);
      currentObjectRef.current.rotation.set(0, 0, 0);
      currentObjectRef.current.scale.set(1, 1, 1);
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black">
      <div ref={containerRef} className="absolute inset-0" />

      {gestureEnabled && (
        <div className="absolute top-4 right-4 z-20">
          <canvas
            ref={canvasRef}
            width="320"
            height="240"
            className="border-2 border-cyan-400 rounded-lg shadow-lg"
          />
          <video
            ref={videoRef}
            className="hidden"
            playsInline
            autoPlay
          />
        </div>
      )}

      <div className="absolute top-4 left-4 z-10 bg-black/80 backdrop-blur-sm p-6 rounded-lg shadow-xl border border-cyan-400/30 max-w-sm max-h-[90vh] overflow-y-auto">
        <h1 className="text-2xl font-bold text-cyan-400 mb-4">3D Gesture Control</h1>
        
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Select Model
          </label>
          <select
            value={currentModel}
            onChange={(e) => {
              setCurrentModel(e.target.value);
              setUploadedModel(null);
            }}
            className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
            disabled={uploadedModel !== null}
          >
            <option value="cube">Cube</option>
            <option value="sphere">Sphere</option>
            <option value="torus">Torus</option>
            <option value="cone">Cone</option>
            <option value="cylinder">Cylinder</option>
            <option value="dodecahedron">Dodecahedron</option>
          </select>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Upload 3D Model (GLB/GLTF)
          </label>
          <input
            type="file"
            accept=".glb,.gltf"
            onChange={handleFileUpload}
            className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-cyan-400 file:text-black hover:file:bg-cyan-300"
          />
          {uploadedModel && (
            <button
              onClick={() => {
                setUploadedModel(null);
                if (sceneRef.current) {
                  addModel(currentModel, sceneRef.current);
                }
              }}
              className="mt-2 text-sm text-red-400 hover:text-red-300"
            >
              Clear uploaded model
            </button>
          )}
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Model Color
          </label>
          <input
            type="color"
            value={modelColor}
            onChange={(e) => setModelColor(e.target.value)}
            className="w-full h-10 rounded cursor-pointer"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Background Color
          </label>
          <input
            type="color"
            value={backgroundColor}
            onChange={(e) => setBackgroundColor(e.target.value)}
            className="w-full h-10 rounded cursor-pointer"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Lighting Mode
          </label>
          <select
            value={lightingMode}
            onChange={(e) => setLightingMode(e.target.value as 'ambient' | 'directional' | 'point')}
            className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <option value="ambient">Ambient</option>
            <option value="directional">Directional</option>
            <option value="point">Point Light</option>
          </select>
        </div>

        <div className="mb-4 space-y-2">
          {!gestureEnabled ? (
            <button
              onClick={initializeGestureDetection}
              className="w-full px-4 py-2 bg-cyan-400 text-black font-semibold rounded-md hover:bg-cyan-300 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              Enable Gesture Control
            </button>
          ) : (
            <button
              onClick={stopGestureDetection}
              className="w-full px-4 py-2 bg-red-500 text-white font-semibold rounded-md hover:bg-red-400 transition-colors focus:outline-none focus:ring-2 focus:ring-red-400"
            >
              Disable Gesture Control
            </button>
          )}
          
          <button
            onClick={resetModel}
            className="w-full px-4 py-2 bg-purple-500 text-white font-semibold rounded-md hover:bg-purple-400 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-400"
          >
            Reset Position
          </button>
        </div>

        <div className="mb-4 p-3 bg-gray-800 rounded-md">
          <p className="text-sm text-gray-300">
            <span className="font-semibold">Control Mode:</span>{' '}
            <span className="text-cyan-400">{controlMode === 'mouse' ? 'Mouse/Keyboard' : 'Hand Gesture'}</span>
          </p>
          {gestureStatus && (
            <p className="text-xs text-gray-400 mt-1">
              {gestureStatus}
            </p>
          )}
        </div>

        <button
          onClick={() => setShowHelp(!showHelp)}
          className="w-full px-4 py-2 bg-gray-700 text-white font-semibold rounded-md hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500"
        >
          {showHelp ? 'Hide' : 'Show'} Controls Help
        </button>
      </div>

      {showHelp && (
        <div className="absolute bottom-4 left-4 z-10 bg-black/90 backdrop-blur-sm p-6 rounded-lg shadow-xl border border-cyan-400/30 max-w-md max-h-[80vh] overflow-y-auto">
          <h2 className="text-xl font-bold text-cyan-400 mb-3">Control Instructions</h2>
          
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">Mouse Controls:</h3>
              <ul className="text-sm text-gray-300 space-y-1">
                <li>• <span className="text-cyan-400">Left Click + Drag:</span> Rotate view</li>
                <li>• <span className="text-cyan-400">Right Click + Drag:</span> Pan view</li>
                <li>• <span className="text-cyan-400">Scroll:</span> Zoom in/out</li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">Keyboard Controls:</h3>
              <ul className="text-sm text-gray-300 space-y-1">
                <li>• <span className="text-cyan-400">Arrow Keys:</span> Move object</li>
                <li>• <span className="text-cyan-400">Q/E:</span> Rotate left/right</li>
                <li>• <span className="text-cyan-400">W/S:</span> Rotate up/down</li>
                <li>• <span className="text-cyan-400">+/-:</span> Scale up/down</li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">Hand Gestures:</h3>
              <ul className="text-sm text-gray-300 space-y-1">
                <li>• <span className="text-cyan-400">Open Hand + Move:</span> Move object</li>
                <li>• <span className="text-cyan-400">Two Fingers Extended:</span> Rotate object</li>
                <li>• <span className="text-cyan-400">Pinch (Thumb + Index):</span> Scale object</li>
                <li className="text-xs text-gray-400 mt-2">Move hand forward/back while pinching to scale</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="absolute bottom-4 right-4 z-10 bg-black/80 backdrop-blur-sm px-4 py-2 rounded-lg border border-cyan-400/30">
        <p className="text-xs text-gray-400">
          Optimized for all devices • WebGL Accelerated
        </p>
      </div>
    </div>
  );
}

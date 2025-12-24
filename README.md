# 3D Interactive Website with Hand Gesture Control

An interactive 3D web application built with **Three.js** and **MediaPipe** that allows users to control 3D models using hand gestures, mouse, or keyboard inputs.

## Features

### 🎮 Hand Gesture Control
- **Open Hand + Move**: Move the 3D object in space
- **Two Fingers Extended**: Rotate the object
- **Pinch (Thumb + Index)**: Scale the object (move hand forward/back while pinching)
- Real-time hand tracking using MediaPipe Hands
- Visual feedback with hand landmark overlay

### 🎨 3D Model Management
- **Built-in Models**: Cube, Sphere, Torus, Cone, Cylinder, Dodecahedron
- **Custom Model Upload**: Upload your own 3D models in GLB or GLTF format
- **Automatic Scaling**: Uploaded models are automatically centered and scaled
- **Shadow Rendering**: All models support dynamic shadows

### 🎯 Interactive Controls
- **Mouse Controls**:
  - Left Click + Drag: Rotate view
  - Right Click + Drag: Pan view
  - Scroll: Zoom in/out
  
- **Keyboard Controls**:
  - Arrow Keys: Move object
  - Q/E: Rotate left/right
  - W/S: Rotate up/down
  - +/-: Scale up/down

### 🎨 Customization Options
- **Model Color Picker**: Change the color of the 3D model
- **Background Color Picker**: Customize the scene background
- **Lighting Modes**: 
  - Ambient: Soft, even lighting
  - Directional: Directional light with shadows
  - Point Light: Localized point light source

### ♿ Accessibility
- Full keyboard navigation support
- Mouse controls as fallback for gesture controls
- Clear visual feedback for all interactions
- ARIA-compliant UI elements
- Focus indicators for all interactive elements

### ⚡ Performance Optimization
- WebGL hardware acceleration
- Efficient rendering with Three.js
- Optimized for both desktop and mobile devices
- Responsive design that adapts to all screen sizes
- Dynamic model loading and unloading

## Technology Stack

- **Next.js 16** - React framework for production
- **React 19** - UI library
- **Three.js** - 3D graphics library
- **MediaPipe Hands** - Hand gesture detection
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first styling

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Modern web browser with WebGL support
- Webcam (for gesture control feature)

### Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the application.

## Usage

### Using Hand Gestures

1. Click the **"Enable Gesture Control"** button
2. Allow camera permissions when prompted
3. Position your hand in front of the camera
4. Use different hand gestures to control the 3D model:
   - Move your open hand to reposition the object
   - Extend two fingers (index and middle) to rotate
   - Pinch your thumb and index finger, then move forward/back to scale

### Uploading Custom Models

1. Click **"Choose File"** in the Upload 3D Model section
2. Select a GLB or GLTF file from your computer
3. The model will automatically load and replace the current object
4. Use the **"Clear uploaded model"** button to return to built-in models

### Customizing the Scene

- Use the color pickers to change model and background colors
- Select different lighting modes for varied visual effects
- Choose from built-in geometric shapes
- Reset the model position at any time with the **"Reset Position"** button

## Project Structure

```
/home/engine/project/
├── app/
│   ├── components/
│   │   └── ThreeScene.tsx    # Main 3D scene component
│   ├── favicon.ico
│   ├── globals.css            # Global styles
│   ├── layout.tsx             # Root layout
│   └── page.tsx               # Home page
├── public/                    # Static assets
├── .gitignore
├── next.config.ts
├── package.json
├── README.md
├── tailwind.config.ts
└── tsconfig.json
```

## Code Structure

### ThreeScene Component

The main component (`ThreeScene.tsx`) handles:

- **Scene Setup**: Initializes Three.js scene, camera, and renderer
- **Model Management**: Loads and manages 3D models
- **Gesture Detection**: Processes MediaPipe hand tracking results
- **Input Handling**: Manages mouse, keyboard, and gesture inputs
- **UI Controls**: Renders the control panel and help information

### Key Functions

- `initializeGestureDetection()`: Sets up MediaPipe Hands and camera
- `onHandsResults()`: Processes hand tracking data
- `processGestures()`: Interprets gestures and controls the 3D object
- `addModel()`: Creates and adds geometric shapes to the scene
- `handleFileUpload()`: Loads custom GLB/GLTF models
- `setupLighting()`: Configures scene lighting

## Browser Compatibility

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

**Note**: Camera access for gesture control requires HTTPS in production.

## Performance Tips

- Close other camera-using applications for better gesture detection
- Ensure good lighting for optimal hand tracking
- Use hardware acceleration in your browser settings
- On mobile devices, mouse controls may be more reliable than gesture detection

## Troubleshooting

### Camera Not Working
- Ensure camera permissions are granted
- Check if another application is using the camera
- Try refreshing the page and allowing permissions again

### Model Not Loading
- Verify the file is in GLB or GLTF format
- Check the file size (very large models may take time to load)
- Ensure the model is properly exported with valid geometry

### Performance Issues
- Try a simpler built-in model
- Reduce browser window size
- Close unnecessary browser tabs
- Disable gesture control if not needed

## Future Enhancements

- Support for additional 3D model formats (OBJ, FBX)
- Multi-hand gesture support
- Custom gesture recording and playback
- Scene presets and templates
- Export/save functionality for scenes
- VR/AR support

## License

This project is provided as-is for educational and commercial use.

## Credits

- Three.js - https://threejs.org/
- MediaPipe - https://mediapipe.dev/
- Next.js - https://nextjs.org/

## Support

For issues or questions, please refer to the inline code comments or documentation.

# VRM Emotion Chat

A web-based emotion-driven chat system with VRM character support. Characters display emotions based on conversation context, powered by local LLM (Ollama).

Note: this is entirely vibe coded. Accepting contributions and PR. 

## Features

- 🎭 **VRM Character Support** - Load any VRM 3D character
- 😊 **Emotion System** - Characters express emotions (happy, sad, angry, relaxed, surprised, neutral)
- 💬 **Streaming Chat** - Real-time streaming responses from Ollama
- 🎨 **Real-time Emotion Analysis** - Automatic emotion detection from conversation
- 🔧 **Fully Local** - No external API dependencies (works with local Ollama)

## Prerequisites

1. **Node.js** (v18 or higher)
2. **Ollama** running locally at `http://localhost:11434`
   - Install from: https://ollama.ai
   - Pull a model: `ollama pull llama2`
3. You need a VRM model. name it `default.vrm`
4. Download animations in `.FBX` format and name them like `idle.fbx`, `wave` 
   and so on.  Place them in /public/animations/ folder. At a minimum you 
   want an`idle.fbx`
5. Choose better chat models than llama2 if you can.
Note: Due to the way FBX and VRM are released (terms), you have to find your 
   own. Unless, someone contributes their own assets to this project. 


## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the dev server:
```bash
npm run dev
```

3. Open your browser to `http://localhost:5173`

4. Upload a VRM character file (download free ones from https://hub.vroid.com/)

5. Start chatting!

## Project Structure

```
├── index.html              # Main HTML with UI
├── src/
│   ├── main.js            # App entry point & Three.js scene setup
│   ├── vrmCharacter.js    # VRM character controller & blend shapes
│   ├── emotionController.js # Emotion detection & analysis
│   └── chatManager.js     # Ollama API integration & chat logic
├── package.json
└── README.md
```

## How It Works

### Emotion Detection

The system uses two methods to detect emotions:

1. **Explicit Emotion Tags**: The LLM can output `[EMOTION:happy]` tags
2. **Keyword Analysis**: Fallback system that analyzes text for emotion keywords

### VRM Blend Shapes

VRM characters have built-in expression presets:
- `happy` → VRMExpressionPresetName.Happy
- `sad` → VRMExpressionPresetName.Sad
- `angry` → VRMExpressionPresetName.Angry
- `relaxed` → VRMExpressionPresetName.Relaxed
- `surprised` → VRMExpressionPresetName.Surprised
- `neutral` → VRMExpressionPresetName.Neutral

Emotions smoothly transition over time using lerp interpolation.

### Ollama Integration

The chat uses Ollama's streaming API (`/api/chat` endpoint). The system prompt instructs the model to optionally include emotion tags:

```
[EMOTION:happy] I'm glad to help you with that!
```

## Configuration

Edit settings in the UI:
- **Ollama URL**: Default is `http://localhost:11434`
- **Model**: Default is `llama2` (change to any Ollama model)

## Customization

### Adding Custom Emotions

Edit `src/emotionController.js`:
```javascript
const emotionKeywords = {
    excited: ['excited', 'thrilled', 'pumped'],
    // ... add more
};
```

Edit `src/vrmCharacter.js`:
```javascript
this.emotionToBlendShapeMap = {
    excited: {
        [VRMExpressionPresetName.Happy]: 1.0,
        [VRMExpressionPresetName.Surprised]: 0.5
    }
};
```

### Using Your Own API Backend

If you have a custom API instead of Ollama, modify `src/chatManager.js`:

```javascript
async streamOllamaResponse(userMessage) {
    // Replace with your API endpoint
    const response = await fetch('YOUR_API_URL', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage })
    });
    
    // Handle your API's response format
}
```

### Integrating KokoroTTS

To add voice synthesis:

1. Add audio playback in `src/chatManager.js`:
```javascript
async playTTS(text) {
    const response = await fetch('YOUR_KOKOROTTS_URL', {
        method: 'POST',
        body: JSON.stringify({ text })
    });
    const audioBlob = await response.blob();
    const audio = new Audio(URL.createObjectURL(audioBlob));
    audio.play();
}
```

2. Call it after receiving a response:
```javascript
this.playTTS(assistantMessage);
```

## Free VRM Characters

Download free VRM characters from:
- https://hub.vroid.com/
- https://booth.pm/ (search for "VRM")
- https://vroid.com/studio (create your own)

## Building for Production

```bash
npm run build
```

Output will be in the `dist/` directory.

## Troubleshooting

**Character not showing?**
- Ensure the VRM file is valid
- Check browser console for errors
- Try a different VRM file from VRoid Hub

**Chat not working?**
- Verify Ollama is running: `ollama list`
- Check Ollama URL in settings
- Ensure model is downloaded: `ollama pull llama2`

**CORS errors?**
- Ollama should automatically allow CORS from localhost
- If issues persist, check Ollama documentation

## License

MIT

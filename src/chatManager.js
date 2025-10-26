export class ChatManager {
    constructor(emotionController, gestureController, app) {
        this.emotionController = emotionController;
        this.gestureController = gestureController;
        this.app = app;
        this.messages = [];
        this.isProcessing = false;

        // Get settings from UI
        this.getSettings();
    }

    getSettings() {
        this.ollamaUrl = import.meta.env.VITE_OLLAMA_URL || 'http://localhost:11434';
        this.model = import.meta.env.VITE_OLLAMA_MODEL || 'llama2';
    }

    addMessage(role, content) {
        this.messages.push({ role, content });
        this.updateChatUI();
    }

    updateChatUI() {
        const container = document.getElementById('chat-messages');
        container.innerHTML = '';

        this.messages.forEach(msg => {
            const div = document.createElement('div');
            div.className = `message ${msg.role}`;
            div.textContent = msg.content;
            container.appendChild(div);
        });

        // Auto scroll to bottom
        container.scrollTop = container.scrollHeight;
    }

    async sendMessage() {
        const input = document.getElementById('chat-input');
        const sendBtn = document.getElementById('send-btn');
        const message = input.value.trim();

        if (!message || this.isProcessing) return;

        // Update settings
        this.getSettings();

        // Add user message
        this.addMessage('user', message);
        input.value = '';

        // Disable input while processing
        this.isProcessing = true;
        sendBtn.disabled = true;
        input.disabled = true;

        try {
            // Call Ollama API with streaming
            await this.streamOllamaResponse(message);
        } catch (error) {
            console.error('Chat error:', error);
            this.addMessage('system', `Error: ${error.message}`);
        } finally {
            this.isProcessing = false;
            sendBtn.disabled = false;
            input.disabled = false;
            input.focus();
        }
    }

    async streamOllamaResponse(userMessage) {
        // Get available animations dynamically
        const availableAnims = this.app.character?.animationManager?.animations 
            ? Object.keys(this.app.character.animationManager.animations)
            : [];
        
        const animList = availableAnims.length > 0 
            ? availableAnims.join(', ')
            : 'wave, point, think, shrug, explain, crossed, bow, celebrate';

        const systemPrompt = `You are a friendly AI assistant with expressive actions. Keep responses concise and natural.

You can express yourself through emotions and actions:

EMOTIONS - Include [EMOTION:the name of emotion] at the start:
- happy, sad, angry, relaxed, surprised, neutral

ACTIONS - Include [ACTION:the name of action] at the start:
Available actions: ${animList}

Examples:
- [EMOTION:happy][ACTION:wave] Hello! I'm so glad to help you with that!
- [EMOTION:relaxed][ACTION:explain] Let me break this down for you...
- [EMOTION:happy][ACTION:Hip Hop Dancing] That's amazing news!

Use actions naturally to enhance your communication! You can use any of the available actions listed above.`;

        // Start speaking animation
        if (this.app.character) {
            this.app.character.startSpeaking();
        }

        const response = await fetch(`${this.ollamaUrl}/api/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: this.model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    ...this.messages.slice(-10), // Keep last 10 messages for context
                    { role: 'user', content: userMessage }
                ],
                stream: true,
            }),
        });

        if (!response.ok) {
            if (this.app.character) {
                this.app.character.stopSpeaking();
            }
            throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
        }

        // Read streaming response
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let assistantMessage = '';
        let emotionDetected = false;
        let gestureDetected = false;

        // Add a placeholder for the assistant message
        this.addMessage('assistant', '');
        const messageIndex = this.messages.length - 1;

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            const lines = chunk.split('\n').filter(line => line.trim());

            for (const line of lines) {
                try {
                    const json = JSON.parse(line);
                    if (json.message && json.message.content) {
                        assistantMessage += json.message.content;
                        
                        // Update the message in real-time
                        this.messages[messageIndex].content = assistantMessage;
                        this.updateChatUI();

                        // Detect emotion and gesture - wait for complete tags
                        if (!emotionDetected) {
                            // Check if we have at least one complete tag (ends with ])
                            const hasCompleteEmotionTag = /\[EMOTION:[^\]]+\]/.test(assistantMessage);
                            const hasCompleteGestureTag = /\[ACTION:[^\]]+\]/.test(assistantMessage);
                            
                            // Parse once we have at least one complete tag, or after 50 chars if no tags
                            if (hasCompleteEmotionTag || hasCompleteGestureTag || assistantMessage.length > 50) {
                                const emotion = this.emotionController.parseEmotionFromResponse(assistantMessage);
                                const gesture = this.gestureController.parseGestureFromResponse(assistantMessage);
                                this.app.onAssistantResponse(emotion, gesture);
                                emotionDetected = true;
                                gestureDetected = true;
                            }
                        }
                    }
                } catch (e) {
                    console.warn('Failed to parse JSON chunk:', line);
                }
            }
        }

        // Stop speaking animation
        if (this.app.character) {
            this.app.character.stopSpeaking();
        }

        // Final emotion/gesture analysis if not detected during streaming
        if (!emotionDetected) {
            const emotion = this.emotionController.parseEmotionFromResponse(assistantMessage);
            const gesture = this.gestureController.parseGestureFromResponse(assistantMessage);
            this.app.onAssistantResponse(emotion, gesture);
        }

        // Clean up emotion and gesture tags from display
        this.messages[messageIndex].content = assistantMessage
            .replace(/\[EMOTION:[^\]]+\]\s*/gi, '')
            .replace(/\[ACTION:[^\]]+\]\s*/gi, '');
        this.updateChatUI();
    }

    // Alternative: Non-streaming version (if your API doesn't support streaming)
    async sendMessageNonStreaming(userMessage) {
        const systemPrompt = `You are a friendly AI assistant. Keep responses concise and natural. 
You can optionally indicate your emotion by including [EMOTION:emotion_name] at the start of your response.
Valid emotions: happy, sad, angry, relaxed, surprised, neutral.`;

        const response = await fetch(`${this.ollamaUrl}/api/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: this.model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    ...this.messages.slice(-10),
                    { role: 'user', content: userMessage }
                ],
                stream: false,
            }),
        });

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        const assistantMessage = data.message.content;

        // Detect emotion
        const emotion = this.emotionController.parseEmotionFromResponse(assistantMessage);
        this.app.onAssistantResponse(emotion);

        // Add to chat (without emotion tag)
        const cleanMessage = assistantMessage.replace(/\[EMOTION:\w+\]\s*/i, '');
        this.addMessage('assistant', cleanMessage);
    }
}

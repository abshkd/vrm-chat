export class ChatManager {
    constructor(emotionController, app) {
        this.emotionController = emotionController;
        this.app = app;
        this.messages = [];
        this.isProcessing = false;

        // Get settings from UI
        this.getSettings();
    }

    getSettings() {
        this.ollamaUrl = document.getElementById('ollama-url').value;
        this.model = document.getElementById('ollama-model').value;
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
        const systemPrompt = `You are a friendly AI assistant. Keep responses concise and natural. 
You can optionally indicate your emotion by including [EMOTION:emotion_name] at the start of your response.
Valid emotions: happy, sad, angry, relaxed, surprised, neutral.
Example: "[EMOTION:happy] I'm glad to help you with that!"`;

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

                        // Detect emotion from the first part of the response
                        if (!emotionDetected && assistantMessage.length > 10) {
                            const emotion = this.emotionController.parseEmotionFromResponse(assistantMessage);
                            this.app.onAssistantResponse(emotion);
                            emotionDetected = true;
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

        // Final emotion analysis if not detected during streaming
        if (!emotionDetected) {
            const emotion = this.emotionController.parseEmotionFromResponse(assistantMessage);
            this.app.onAssistantResponse(emotion);
        }

        // Clean up emotion tag from display
        this.messages[messageIndex].content = assistantMessage.replace(/\[EMOTION:\w+\]\s*/i, '');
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

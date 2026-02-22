import speech_recognition as sr
from gtts import gTTS
import os
import uuid

def text_to_speech(text, lang='en', output_path=None):
    """
    Converts text to speech using Google TTS (Online).
    Returns the path to the saved audio file.
    """
    try:
        if not output_path:
            filename = f"tts_{uuid.uuid4().hex[:8]}.mp3"
            output_path = os.path.join(os.path.dirname(__file__), 'media', filename)
            os.makedirs(os.path.dirname(output_path), exist_ok=True)
            
        tts = gTTS(text=text, lang=lang, slow=False)
        tts.save(output_path)
        return output_path
    except Exception as e:
        print(f"TTS Error: {e}")
        return None

def speech_to_text(audio_file_path, lang='en-IN'):
    """
    Converts an audio file (.wav format typically required for SR) to text.
    lang code mapping examples:
    - English (India): 'en-IN'
    - Hindi: 'hi-IN'
    - Odia 'or-IN' may have limited support in standard free Google SR but fallback works.
    """
    recognizer = sr.Recognizer()
    try:
        with sr.AudioFile(audio_file_path) as source:
            audio_data = recognizer.record(source)
            text = recognizer.recognize_google(audio_data, language=lang)
            return text
    except sr.UnknownValueError:
        return "" # Audio not understood
    except sr.RequestError as e:
        print(f"Could not request results from STT service; {e}")
        return ""
    except Exception as e:
        print(f"STT Error: {e}")
        return ""

from deep_translator import GoogleTranslator
from deep_translator.exceptions import LanguageNotSupportedException
import langid

def detect_language(text):
    """
    Detects the language of the inputted text using langid.
    Returns the language code (e.g., 'en', 'hi', 'or').
    """
    try:
        lang, _ = langid.classify(text)
        return lang
    except Exception:
        return 'en' # Fallback to english

def translate_text(text, target_language):
    """
    Translates text to the target language code.
    Common codes:
    - English: 'en'
    - Hindi: 'hi'
    - Odia: 'or'
    """
    # Quick bypass if target is already the detected language
    if detect_language(text) == target_language:
        return text
        
    try:
        # deep-translator's GoogleTranslator is stable and fast
        translator = GoogleTranslator(source='auto', target=target_language)
        result = translator.translate(text)
        return result
    except LanguageNotSupportedException:
        # Fallback if Odia is temporarily unsupported or mapping issues
        return text
    except Exception as e:
        print(f"Translation error: {str(e)}")
        return text

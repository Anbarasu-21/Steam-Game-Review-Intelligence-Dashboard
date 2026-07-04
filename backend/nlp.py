import os
import pickle
import re
import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer

# Ensure NLTK resources are available
nltk.download('punkt', quiet=True)
nltk.download('stopwords', quiet=True)
nltk.download('wordnet', quiet=True)
nltk.download('omw-1.4', quiet=True)

# Initialize NLP tools
stop_words = set(stopwords.words('english'))
lemmatizer = WordNetLemmatizer()

# ----------------------------------------------------------------
# Emoji → Sentiment Word Mapping
# Instead of removing emojis, we convert them to descriptive words
# so the ML model can learn their sentiment signal via TF-IDF.
# ----------------------------------------------------------------
EMOJI_SENTIMENT_MAP = {
    # Strong Positive
    '😊': 'happy',      '😄': 'happy',      '😁': 'happy',
    '😍': 'love',       '🥰': 'love',       '😘': 'love',
    '❤️': 'love',       '♥️': 'love',       '💕': 'love',
    '💖': 'love',       '💯': 'excellent',   '🔥': 'amazing',
    '✨': 'wonderful',  '⭐': 'star',        '🌟': 'outstanding',
    '👍': 'good',       '👌': 'perfect',     '🙌': 'great',
    '🎉': 'amazing',    '🥳': 'happy',       '😎': 'cool',
    '💪': 'strong',     '🤩': 'excited',     '😃': 'happy',
    '😀': 'happy',      '🏆': 'winner',      '✅': 'good',
    '👏': 'excellent',  '💝': 'love',        '😋': 'delicious',
    '🤗': 'warm',       '💫': 'wonderful',   '🎊': 'celebrate',

    # Negative
    '😡': 'angry',      '🤬': 'furious',     '😠': 'angry',
    '😤': 'frustrated', '😒': 'disappointed','😞': 'sad',
    '😢': 'sad',        '😭': 'very sad',    '💔': 'heartbroken',
    '👎': 'bad',        '🤮': 'disgusting',  '😫': 'exhausted',
    '😩': 'terrible',   '🙁': 'unhappy',     '😿': 'sad',
    '❌': 'wrong',      '🚫': 'wrong',       '⛔': 'wrong',
    '😰': 'stressed',   '😨': 'scared',      '🤦': 'disappointed',
    '😑': 'annoyed',    '😐': 'neutral',     '🤯': 'shocked',

    # Neutral / Mixed
    '🤔': 'thinking',   '😶': 'neutral',     '🙄': 'annoyed',
    '😬': 'awkward',    '🤷': 'unsure',      '😴': 'boring',
    '💭': 'thinking',   '❓': 'confused',
}

MODEL_DIR = r"c:\Users\anbar\.antigravity\web_scraping & customer sentiment\backend\dataset.csv"
MODEL_PATH = os.path.join(MODEL_DIR, "sentiment_model.pkl")
VECTORIZER_PATH = os.path.join(MODEL_DIR, "tfidf_vectorizer.pkl")

_model = None
_vectorizer = None

def load_sentiment_model():
    """Loads the model and vectorizer from disk, training them first if missing."""
    global _model, _vectorizer
    if _model is not None and _vectorizer is not None:
        return _model, _vectorizer
        
    if not os.path.exists(MODEL_PATH) or not os.path.exists(VECTORIZER_PATH):
        print("Model or vectorizer pickles not found. Training model now...")
        from backend.train_model import train_sentiment_model
        try:
            train_sentiment_model()
        except Exception as e:
            print("Failed to train model automatically:", e)
            raise e
            
    with open(MODEL_PATH, 'rb') as f:
        _model = pickle.load(f)
    with open(VECTORIZER_PATH, 'rb') as f:
        _vectorizer = pickle.load(f)
        
    return _model, _vectorizer

def convert_emojis_to_words(text):
    """
    Replaces known emojis with their sentiment word equivalents.
    Emojis not in the map are removed later by the regex cleaner.
    This preserves the sentiment signal carried by emojis.
    """
    for emoji_char, word in EMOJI_SENTIMENT_MAP.items():
        text = text.replace(emoji_char, f' {word} ')
    return text

def clean_and_preprocess_text(text):
    """
    Full NLP preprocessing pipeline:
    1. Convert emojis → sentiment words  (PRESERVES emoji signal)
    2. Lowercase
    3. Remove URLs, handles, HTML
    4. Remove remaining non-alphabetic characters
    5. Tokenize, remove stopwords, lemmatize
    """
    if not isinstance(text, str):
        return ""

    # 1. Convert emojis to sentiment words BEFORE any stripping
    text = convert_emojis_to_words(text)

    # 2. Lowercase conversion
    text = text.lower()

    # 3. URL removal
    text = re.sub(r'https?://\S+|www\.\S+', '', text)

    # 4. User handle removal (@username)
    text = re.sub(r'@\w+', '', text)

    # 5. HTML tags removal
    text = re.sub(r'<.*?>', '', text)

    # 6. Remove remaining non-alphabetic characters
    #    (emojis already converted to words, so this only strips punctuation)
    text = re.sub(r'[^a-zA-Z\s]', '', text)

    # 7. Extra spaces removal
    text = re.sub(r'\s+', ' ', text).strip()

    # 8. Tokenization, Stop-word removal, and Lemmatization
    words = text.split()
    cleaned_words = [
        lemmatizer.lemmatize(word)
        for word in words
        if word not in stop_words and len(word) > 1
    ]

    return " ".join(cleaned_words)

def predict_sentiment(text):
    """
    Predicts sentiment for a given raw text.
    Returns a tuple: (sentiment_label, confidence_score, clean_text)
    sentiment_label is one of 'positive', 'neutral', 'negative'
    confidence_score is a float between 0.0 and 1.0
    """
    if not text or not isinstance(text, str) or not text.strip():
        return 'neutral', 0.5, ""
        
    clean_text = clean_and_preprocess_text(text)
    
    # If the clean text is completely empty after stopword removal, fallback to raw text cleaning
    if not clean_text:
        clean_text = text.lower().strip()
        
    try:
        model, vectorizer = load_sentiment_model()
        
        # Vectorize
        features = vectorizer.transform([clean_text])
        
        # Predict class probabilities
        probs = model.predict_proba(features)[0]
        
        # Find index of max probability
        classes = model.classes_
        max_idx = probs.argmax()
        
        sentiment_label = classes[max_idx]
        confidence_score = float(probs[max_idx])
        
        return sentiment_label, confidence_score, clean_text
    except Exception as e:
        print(f"Error during sentiment prediction: {e}")
        # Standard fallback if model training/loading fails
        return 'neutral', 0.5, clean_text

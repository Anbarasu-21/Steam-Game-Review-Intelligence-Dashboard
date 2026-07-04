import os
import re
import pickle
import pandas as pd
import numpy as np
import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, accuracy_score

# Download NLTK resources
print("Downloading NLTK resources...")
nltk.download('punkt', quiet=True)
nltk.download('stopwords', quiet=True)
nltk.download('wordnet', quiet=True)
nltk.download('omw-1.4', quiet=True)

# Initialize NLP tools
stop_words = set(stopwords.words('english'))
lemmatizer = WordNetLemmatizer()

# ----------------------------------------------------------------
# Emoji → Sentiment Word Mapping
# ----------------------------------------------------------------
EMOJI_SENTIMENT_MAP = {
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
    '😡': 'angry',      '🤬': 'furious',     '😠': 'angry',
    '😤': 'frustrated', '😒': 'disappointed','😞': 'sad',
    '😢': 'sad',        '😭': 'very sad',    '💔': 'heartbroken',
    '👎': 'bad',        '🤮': 'disgusting',  '😫': 'exhausted',
    '😩': 'terrible',   '🙁': 'unhappy',     '😿': 'sad',
    '❌': 'wrong',      '🚫': 'wrong',       '⛔': 'wrong',
    '😰': 'stressed',   '😨': 'scared',      '🤦': 'disappointed',
    '😑': 'annoyed',    '😐': 'neutral',     '🤯': 'shocked',
    '🤔': 'thinking',   '😶': 'neutral',     '🙄': 'annoyed',
    '😬': 'awkward',    '🤷': 'unsure',      '😴': 'boring',
    '💭': 'thinking',   '❓': 'confused',
}

def convert_emojis_to_words(text):
    """Replaces known emojis with sentiment words before text cleaning."""
    for emoji_char, word in EMOJI_SENTIMENT_MAP.items():
        text = text.replace(emoji_char, f' {word} ')
    return text

def clean_and_preprocess_text(text):
    """
    Full NLP preprocessing pipeline:
    1. Convert emojis → sentiment words (preserves emoji signal)
    2. Lowercase, remove URLs/handles/HTML
    3. Remove remaining non-alphabetic characters
    4. Tokenize, remove stopwords, lemmatize
    """
    if not isinstance(text, str):
        return ""

    # 1. Convert emojis to words FIRST
    text = convert_emojis_to_words(text)

    # 2. Lowercase conversion
    text = text.lower()

    # 3. URL removal
    text = re.sub(r'https?://\S+|www\.\S+', '', text)

    # 4. User handle removal
    text = re.sub(r'@\w+', '', text)

    # 5. HTML tags removal
    text = re.sub(r'<.*?>', '', text)

    # 6. Remove remaining non-alphabetic characters (punctuation only now)
    text = re.sub(r'[^a-zA-Z\s]', '', text)

    # 7. Extra spaces
    text = re.sub(r'\s+', ' ', text).strip()

    # 8. Tokenize, remove stopwords, lemmatize
    words = text.split()
    cleaned_words = [
        lemmatizer.lemmatize(word)
        for word in words
        if word not in stop_words and len(word) > 1
    ]

    return " ".join(cleaned_words)

def train_sentiment_model():
    dataset_path = r"c:\Users\anbar\.antigravity\web_scraping & customer sentiment\backend\dataset.csv\steam_dataset.csv\steam_game_reviews_730945.csv"
    
    if not os.path.exists(dataset_path):
        raise FileNotFoundError(f"Dataset not found at {dataset_path}")
        
    print(f"Loading dataset from {dataset_path}... (This might take 10-15 seconds due to file size)")
    # Load dataset with latin1/utf-8 compatibility
    try:
        df = pd.read_csv(dataset_path, encoding='utf-8')
    except Exception:
        df = pd.read_csv(dataset_path, encoding='latin1')
        
    # Drop rows where review text or voted_up is missing
    df = df.dropna(subset=['review', 'voted_up'])
    
    # Clean string representation of boolean column just in case
    df['voted_up'] = df['voted_up'].astype(bool)
    
    # Map voted_up (True -> positive, False -> negative)
    df['sentiment'] = df['voted_up'].map({True: 'positive', False: 'negative'})
    
    print(f"Total reviews in dataset: {df.shape[0]}")
    print("Class distribution in raw dataset:")
    print(df['sentiment'].value_counts())
    
    # Balance classes and sample to keep training extremely fast and stable
    sample_size_per_class = 30000
    pos_df = df[df['sentiment'] == 'positive']
    neg_df = df[df['sentiment'] == 'negative']
    
    actual_pos_sample = min(sample_size_per_class, len(pos_df))
    actual_neg_sample = min(sample_size_per_class, len(neg_df))
    final_sample = min(actual_pos_sample, actual_neg_sample)
    
    print(f"Sampling a balanced set of {final_sample * 2} reviews ({final_sample} positive, {final_sample} negative) for optimal training speeds.")
    
    balanced_df = pd.concat([
        pos_df.sample(n=final_sample, random_state=42),
        neg_df.sample(n=final_sample, random_state=42)
    ]).sample(frac=1, random_state=42).reset_index(drop=True)
    
    print("Preprocessing Steam reviews... (This may take a minute)")
    balanced_df['clean_text'] = balanced_df['review'].apply(clean_and_preprocess_text)
    
    # Drop rows that became empty after preprocessing
    balanced_df = balanced_df[balanced_df['clean_text'] != '']
    
    X = balanced_df['clean_text']
    y = balanced_df['sentiment']
    
    # Split into train and test sets
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    print(f"Training set size: {len(X_train)}")
    print(f"Testing set size: {len(X_test)}")
    
    # Feature extraction using TF-IDF
    print("Extracting TF-IDF features...")
    vectorizer = TfidfVectorizer(max_features=5000, ngram_range=(1, 2))
    X_train_tfidf = vectorizer.fit_transform(X_train)
    X_test_tfidf = vectorizer.transform(X_test)
    
    # Train Logistic Regression Model
    print("Training Logistic Regression Model...")
    model = LogisticRegression(max_iter=1000, random_state=42)
    model.fit(X_train_tfidf, y_train)
    
    # Evaluate model
    y_pred = model.predict(X_test_tfidf)
    accuracy = accuracy_score(y_test, y_pred)
    print(f"\nModel Accuracy: {accuracy:.4f}")
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred))
    
    # Save the model and vectorizer
    model_dir = r"c:\Users\anbar\.antigravity\web_scraping & customer sentiment\backend\dataset.csv"
    model_path = os.path.join(model_dir, "sentiment_model.pkl")
    vectorizer_path = os.path.join(model_dir, "tfidf_vectorizer.pkl")
    
    print(f"Saving model to {model_path}...")
    with open(model_path, 'wb') as f:
        pickle.dump(model, f)
        
    print(f"Saving vectorizer to {vectorizer_path}...")
    with open(vectorizer_path, 'wb') as f:
        pickle.dump(vectorizer, f)
        
    print("Model training on Steam dataset completed successfully!")

if __name__ == "__main__":
    train_sentiment_model()

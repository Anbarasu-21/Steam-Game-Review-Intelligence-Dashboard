import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-sentiment-secret-key-12983719')
    
    # Database Configuration
    # Defaults to SQLite inside backend/instance/sentiment_dashboard.db
    # To use MySQL, set DATABASE_URL=mysql+mysqlconnector://username:password@localhost:3306/db_name in .env
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        'DATABASE_URL', 
        f'sqlite:///{os.path.join(BASE_DIR, "instance", "sentiment_dashboard.db")}'
    )
    
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # Ensure instance folder exists
    os.makedirs(os.path.join(BASE_DIR, "instance"), exist_ok=True)

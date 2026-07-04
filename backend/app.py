import os
from flask import Flask
from flask_cors import CORS
from backend.config import Config
from backend.models import db

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    
    # Enable CORS for frontend requests
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    
    # Initialize Database
    db.init_app(app)
    
    # Register blueprints/routes
    from backend.routes import api_bp
    app.register_blueprint(api_bp, url_prefix='/api')
    
    # Initialize DB tables and verify/train ML models
    with app.app_context():
        # Create database tables if they do not exist
        db.create_all()
        print("Database tables initialized.")
        
        # Load or train sentiment analysis model at startup
        try:
            print("Preloading Machine Learning sentiment model...")
            from backend.nlp import load_sentiment_model
            load_sentiment_model()
            print("Sentiment model loaded successfully.")
        except Exception as e:
            print("Warning: Could not preload/train sentiment model at startup:", e)
            
    @app.route('/')
    def index():
        return {"status": "running", "message": "Steam Sentiment Dashboard Backend API"}
        
    return app

if __name__ == "__main__":
    app = create_app()
    app.run(host="127.0.0.1", port=5000, debug=True)

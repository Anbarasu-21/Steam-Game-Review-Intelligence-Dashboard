from datetime import datetime
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class Game(db.Model):
    __tablename__ = 'games'

    AppID       = db.Column(db.Integer, primary_key=True)   # Steam App ID
    Name        = db.Column(db.String(255), nullable=False)
    Developer   = db.Column(db.String(200), nullable=True)
    Publisher   = db.Column(db.String(200), nullable=True)
    Genre       = db.Column(db.String(200), nullable=True)
    HeaderImage = db.Column(db.Text, nullable=True)          # CDN image URL
    Description = db.Column(db.Text, nullable=True)
    TotalFetched = db.Column(db.Integer, default=0)

    reviews = db.relationship('Review', backref='game',
                              cascade='all, delete-orphan', lazy=True)

    def to_dict(self):
        return {
            'AppID':        self.AppID,
            'Name':         self.Name,
            'Developer':    self.Developer,
            'Publisher':    self.Publisher,
            'Genre':        self.Genre,
            'HeaderImage':  self.HeaderImage,
            'Description':  self.Description,
            'TotalFetched': self.TotalFetched,
        }


class Review(db.Model):
    __tablename__ = 'reviews'

    ReviewID      = db.Column(db.Integer, primary_key=True, autoincrement=True)
    AppID         = db.Column(db.Integer, db.ForeignKey('games.AppID', ondelete='CASCADE'), nullable=False)
    SteamID       = db.Column(db.String(30), nullable=True)   # author steam id
    ReviewText    = db.Column(db.Text, nullable=False)
    VotedUp       = db.Column(db.Boolean, nullable=False)      # Steam thumb up/down
    PlaytimeHours = db.Column(db.Float, default=0.0)
    HelpfulVotes  = db.Column(db.Integer, default=0)
    Date          = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    sentiment_rel = db.relationship('Sentiment', backref='review',
                                    cascade='all, delete-orphan',
                                    uselist=False, lazy=True)

    def to_dict(self):
        s = self.sentiment_rel
        return {
            'ReviewID':      self.ReviewID,
            'AppID':         self.AppID,
            'ReviewText':    self.ReviewText,
            'VotedUp':       self.VotedUp,
            'PlaytimeHours': round(self.PlaytimeHours, 1),
            'HelpfulVotes':  self.HelpfulVotes,
            'Date':          self.Date.strftime('%Y-%m-%d'),
            'Sentiment':     s.Sentiment      if s else None,
            'Confidence':    s.ConfidenceScore if s else None,
            'ProcessedText': s.ProcessedText  if s else None,
            'IsMismatch':    s.IsMismatch     if s else False,
        }


class Sentiment(db.Model):
    __tablename__ = 'sentiments'

    SentimentID    = db.Column(db.Integer, primary_key=True, autoincrement=True)
    ReviewID       = db.Column(db.Integer,
                               db.ForeignKey('reviews.ReviewID', ondelete='CASCADE'),
                               nullable=False)
    Sentiment      = db.Column(db.String(20), nullable=False)  # positive/neutral/negative
    ConfidenceScore = db.Column(db.Float,  nullable=False)
    ProcessedText  = db.Column(db.Text,   nullable=False)
    IsMismatch     = db.Column(db.Boolean, default=False)       # voted_up ≠ ML sentiment

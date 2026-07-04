from flask import Blueprint, request, jsonify
from backend.models import db, Game, Review, Sentiment
from backend.steam_api import search_games, get_game_details, fetch_reviews
from backend.nlp import predict_sentiment
from collections import Counter
import re

api_bp = Blueprint('api', __name__)

@api_bp.route('/search', methods=['GET'])
def search_steam_games():
    """
    Search Steam games by name.
    Query Param: q
    """
    query = request.args.get('q', '').strip()
    if not query:
        return jsonify([])
    results = search_games(query)
    return jsonify(results)

@api_bp.route('/fetch_reviews', methods=['POST'])
def fetch_and_analyze_reviews():
    """
    Fetches reviews from Steam and runs sentiment analysis.
    Request body: {
        "appid": 12345,
        "count": 200,
        "force_refresh": false
    }
    """
    data = request.get_json() or {}
    appid = data.get('appid')
    count = data.get('count', 200)
    force_refresh = data.get('force_refresh', False)

    if not appid:
        return jsonify({"error": "appid is required"}), 400

    try:
        appid = int(appid)
    except ValueError:
        return jsonify({"error": "Invalid appid"}), 400

    # 1. Check if game already exists in database
    existing_game = Game.query.get(appid)
    if existing_game and not force_refresh:
        return jsonify({
            "message": "Game details and reviews retrieved from database.",
            "game": existing_game.to_dict(),
            "fetched_count": len(existing_game.reviews)
        }), 200

    # 2. Fetch fresh game details from Steam
    game_info = get_game_details(appid)
    if not game_info:
        return jsonify({"error": "Failed to retrieve game details from Steam Store API."}), 404

    # 3. Fetch reviews from Steam Review API
    steam_reviews = fetch_reviews(appid, count=count)
    if not steam_reviews:
        return jsonify({"error": "No reviews found or failed to fetch reviews from Steam API."}), 404

    # 4. If game details exist, delete old records to avoid duplication on refresh
    if existing_game:
        db.session.delete(existing_game)
        db.session.commit()

    # 5. Insert Game record
    game_obj = Game(
        AppID=appid,
        Name=game_info["name"],
        Developer=game_info["developer"],
        Publisher=game_info["publisher"],
        Genre=game_info["genre"],
        HeaderImage=game_info["header_image"],
        Description=game_info["description"],
        TotalFetched=len(steam_reviews)
    )
    db.session.add(game_obj)
    db.session.commit()

    # 6. Preprocess, run sentiment prediction, and save reviews
    for rev in steam_reviews:
        # ML Sentiment prediction on review text
        sentiment_label, confidence_score, processed_text = predict_sentiment(rev["review_text"])

        # Create review record
        review_obj = Review(
            AppID=appid,
            SteamID=rev["steam_id"],
            ReviewText=rev["review_text"],
            VotedUp=rev["voted_up"],
            PlaytimeHours=rev["playtime_hours"],
            HelpfulVotes=rev["helpful_votes"],
            Date=rev["date"]
        )
        db.session.add(review_obj)
        db.session.flush()

        # Determine if there is a mismatch (sarcasm / conflict)
        # Sarcasm heuristic: Recommended (VotedUp=True) but sentiment is negative, or vice-versa
        is_mismatch = False
        if rev["voted_up"] and sentiment_label == "negative":
            is_mismatch = True
        elif not rev["voted_up"] and sentiment_label == "positive":
            is_mismatch = True

        # Create sentiment record
        sentiment_obj = Sentiment(
            ReviewID=review_obj.ReviewID,
            Sentiment=sentiment_label,
            ConfidenceScore=confidence_score,
            ProcessedText=processed_text,
            IsMismatch=is_mismatch
        )
        db.session.add(sentiment_obj)

    db.session.commit()
    return jsonify({
        "message": f"Successfully analyzed {len(steam_reviews)} reviews for '{game_info['name']}'.",
        "game": game_obj.to_dict(),
        "fetched_count": len(steam_reviews)
    }), 201

@api_bp.route('/games', methods=['GET'])
def get_games():
    """Lists all analyzed games."""
    games = Game.query.all()
    return jsonify([g.to_dict() for g in games])

@api_bp.route('/reviews', methods=['GET'])
def get_reviews():
    """
    Retrieves reviews with filter options.
    Query Params:
    - appid: Game Steam App ID (required/optional)
    - sentiment: 'positive', 'neutral', 'negative'
    - voted_up: 'recommended', 'not_recommended'
    - search: Keyword search
    - mismatch: 'true' (filter by sarcasm/mismatched reviews)
    - limit: limit output rows
    """
    appid = request.args.get('appid', type=int)
    sentiment = request.args.get('sentiment', type=str)
    voted_up = request.args.get('voted_up', type=str)
    search_query = request.args.get('search', type=str)
    mismatch = request.args.get('mismatch', type=str)
    limit = request.args.get('limit', default=100, type=int)

    query = Review.query

    if appid:
        query = query.filter(Review.AppID == appid)
    if voted_up == 'recommended':
        query = query.filter(Review.VotedUp == True)
    elif voted_up == 'not_recommended':
        query = query.filter(Review.VotedUp == False)

    if sentiment or search_query or mismatch == 'true':
        query = query.join(Sentiment, Review.ReviewID == Sentiment.ReviewID)
        if sentiment:
            query = query.filter(Sentiment.Sentiment == sentiment.lower().strip())
        if mismatch == 'true':
            query = query.filter(Sentiment.IsMismatch == True)
        if search_query:
            query = query.filter(
                (Review.ReviewText.ilike(f"%{search_query}%")) |
                (Sentiment.ProcessedText.ilike(f"%{search_query}%"))
            )

    reviews = query.order_by(Review.Date.desc()).limit(limit).all()
    return jsonify([r.to_dict() for r in reviews])

@api_bp.route('/dashboard', methods=['GET'])
def get_dashboard_stats():
    """
    Retrieves game-specific or global dashboard metrics.
    Query Params:
    - appid: Game AppID
    """
    appid = request.args.get('appid', type=int)

    review_query = Review.query
    sentiment_query = db.session.query(Sentiment).join(Review, Review.ReviewID == Sentiment.ReviewID)

    if appid:
        review_query = review_query.filter(Review.AppID == appid)
        sentiment_query = sentiment_query.filter(Review.AppID == appid)

    total_reviews = review_query.count()
    if total_reviews == 0:
        return jsonify({
            "total_reviews": 0,
            "positive_count": 0,
            "negative_count": 0,
            "neutral_count": 0,
            "positive_pct": 0,
            "negative_pct": 0,
            "neutral_pct": 0,
            "recommended_count": 0,
            "not_recommended_count": 0,
            "recommended_pct": 0,
            "average_playtime": 0,
            "mismatch_count": 0,
            "net_sentiment_score": 0
        })

    # Sentiment Breakdown
    pos_count = sentiment_query.filter(Sentiment.Sentiment == 'positive').count()
    neg_count = sentiment_query.filter(Sentiment.Sentiment == 'negative').count()
    neu_count = sentiment_query.filter(Sentiment.Sentiment == 'neutral').count()

    # Mismatch count
    mismatch_count = sentiment_query.filter(Sentiment.IsMismatch == True).count()

    # Steam Recommendation Breakdown
    rec_count = review_query.filter(Review.VotedUp == True).count()
    not_rec_count = total_reviews - rec_count

    # Playtime calculation
    playtimes = [r.PlaytimeHours for r in review_query.with_entities(Review.PlaytimeHours).all()]
    avg_playtime = sum(playtimes) / len(playtimes) if playtimes else 0.0

    net_sentiment = ((pos_count - neg_count) / total_reviews) * 100

    return jsonify({
        "total_reviews": total_reviews,
        "positive_count": pos_count,
        "negative_count": neg_count,
        "neutral_count": neu_count,
        "positive_pct": round((pos_count / total_reviews) * 100, 1),
        "negative_pct": round((neg_count / total_reviews) * 100, 1),
        "neutral_pct": round((neu_count / total_reviews) * 100, 1),
        "recommended_count": rec_count,
        "not_recommended_count": not_rec_count,
        "recommended_pct": round((rec_count / total_reviews) * 100, 1),
        "average_playtime": round(avg_playtime, 1),
        "mismatch_count": mismatch_count,
        "net_sentiment_score": round(net_sentiment, 1)
    })

@api_bp.route('/analytics', methods=['GET'])
def get_analytics_data():
    """
    Exposes chart data.
    Query Params:
    - appid: Game AppID
    """
    appid = request.args.get('appid', type=int)

    review_query = Review.query
    if appid:
        review_query = review_query.filter(Review.AppID == appid)

    reviews = review_query.all()
    if not reviews:
        return jsonify({
            "sentiment_distribution": [],
            "steam_recommendation_distribution": [],
            "monthly_trends": [],
            "top_keywords": [],
            "game_comparison": []
        })

    # --- A. Sentiment Distribution ---
    sentiments = [r.sentiment_rel.Sentiment for r in reviews if r.sentiment_rel]
    sent_counts = Counter(sentiments)
    sentiment_dist = [
        {"name": "Positive", "value": sent_counts.get("positive", 0), "color": "#10B981"},
        {"name": "Neutral", "value": sent_counts.get("neutral", 0), "color": "#F59E0B"},
        {"name": "Negative", "value": sent_counts.get("negative", 0), "color": "#EF4444"}
    ]

    # --- B. Steam Recommendation (Thumbs Up/Down) ---
    rec_count = sum(1 for r in reviews if r.VotedUp)
    not_rec_count = len(reviews) - rec_count
    steam_rec_dist = [
        {"name": "Recommended", "value": rec_count, "color": "#3b82f6"},
        {"name": "Not Recommended", "value": not_rec_count, "color": "#ef4444"}
    ]

    # --- C. Monthly Trends ---
    monthly_data = {}
    for r in reviews:
        month_str = r.Date.strftime('%b %Y')
        month_sort_key = r.Date.strftime('%Y-%m')

        if month_sort_key not in monthly_data:
            monthly_data[month_sort_key] = {
                "month": month_str,
                "total": 0,
                "positive": 0,
                "negative": 0,
                "sort_key": month_sort_key
            }

        monthly_data[month_sort_key]["total"] += 1
        if r.sentiment_rel:
            sent = r.sentiment_rel.Sentiment
            if sent == 'positive':
                monthly_data[month_sort_key]["positive"] += 1
            elif sent == 'negative':
                monthly_data[month_sort_key]["negative"] += 1

    sorted_months = sorted(monthly_data.values(), key=lambda x: x["sort_key"])
    monthly_trends = [
        {
            "month": m["month"],
            "Reviews": m["total"],
            "Positive": m["positive"],
            "Negative": m["negative"]
        } for m in sorted_months
    ]

    # --- D. Top Keywords ---
    processed_words = []
    for r in reviews:
        if r.sentiment_rel and r.sentiment_rel.ProcessedText:
            processed_words.extend(r.sentiment_rel.ProcessedText.split())

    processed_words = [w for w in processed_words if len(w) > 2]
    word_counts = Counter(processed_words).most_common(15)
    top_keywords = [{"text": word, "value": count} for word, count in word_counts]

    # --- E. Game Comparison ---
    games = Game.query.all()
    game_comparison = []
    for g in games:
        g_reviews = g.reviews
        if g_reviews:
            g_rec = sum(1 for r in g_reviews if r.VotedUp)
            g_pos = sum(1 for r in g_reviews if r.sentiment_rel and r.sentiment_rel.Sentiment == 'positive')
            game_comparison.append({
                "game_name": g.Name[:20] + "..." if len(g.Name) > 20 else g.Name,
                "Steam Rec %": round((g_rec / len(g_reviews)) * 100, 1),
                "ML Positive %": round((g_pos / len(g_reviews)) * 100, 1),
                "Reviews Count": len(g_reviews)
            })

    game_comparison = sorted(game_comparison, key=lambda x: x["Steam Rec %"], reverse=True)[:5]

    return jsonify({
        "sentiment_distribution": sentiment_dist,
        "steam_recommendation_distribution": steam_rec_dist,
        "monthly_trends": monthly_trends,
        "top_keywords": top_keywords,
        "game_comparison": game_comparison
    })

@api_bp.route('/reviews/<int:review_id>', methods=['DELETE'])
def delete_review(review_id):
    """Deletes a review."""
    review = Review.query.get(review_id)
    if not review:
        return jsonify({"error": "Review not found."}), 404

    db.session.delete(review)
    db.session.commit()
    return jsonify({"message": f"Review {review_id} successfully deleted."}), 200

@api_bp.route('/games/<int:appid>', methods=['DELETE'])
def delete_game(appid):
    """Deletes a game and all its reviews/sentiments."""
    game = Game.query.get(appid)
    if not game:
        return jsonify({"error": "Game not found."}), 404

    db.session.delete(game)
    db.session.commit()
    return jsonify({"message": f"Game '{game.Name}' and all associated reviews successfully deleted."}), 200

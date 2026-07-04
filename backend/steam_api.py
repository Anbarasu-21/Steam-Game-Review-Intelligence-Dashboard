"""
steam_api.py
Handles all communication with Steam's public APIs.

Endpoints used:
  Search  : https://store.steampowered.com/api/storesearch/
  Details : https://store.steampowered.com/api/appdetails
  Reviews : https://store.steampowered.com/appreviews/<appid>
"""

import time
import requests
from datetime import datetime

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                  "AppleWebKit/537.36 (KHTML, like Gecko) "
                  "Chrome/120.0.0.0 Safari/537.36"
}


# ─────────────────────────────────────────────
# 1.  GAME SEARCH
# ─────────────────────────────────────────────
def search_games(query: str, limit: int = 8) -> list[dict]:
    """
    Search Steam store for games matching *query*.
    Returns a list of dicts: [{appid, name, image}, ...]
    """
    url = "https://store.steampowered.com/api/storesearch/"
    params = {"term": query, "cc": "us", "l": "en"}

    try:
        resp = requests.get(url, params=params, headers=HEADERS, timeout=10)
        resp.raise_for_status()
        data = resp.json()
        items = data.get("items", [])[:limit]
        return [
            {
                "appid": item["id"],
                "name":  item["name"],
                "image": item.get("tiny_image", ""),
            }
            for item in items
        ]
    except Exception as exc:
        print(f"[steam_api] search_games error: {exc}")
        return []


# ─────────────────────────────────────────────
# 2.  GAME DETAILS
# ─────────────────────────────────────────────
def get_game_details(appid: int) -> dict | None:
    """
    Fetch full game metadata from Steam store API.
    Returns a dict with name, developer, publisher, genre,
    header_image, description — or None on failure.
    """
    url = "https://store.steampowered.com/api/appdetails"
    params = {"appids": appid, "cc": "us", "l": "en"}

    try:
        resp = requests.get(url, params=params, headers=HEADERS, timeout=10)
        resp.raise_for_status()
        data = resp.json()

        game_data = data.get(str(appid), {})
        if not game_data.get("success"):
            return None

        info = game_data["data"]
        genres = ", ".join(g["description"] for g in info.get("genres", []))
        developers = ", ".join(info.get("developers", []))
        publishers = ", ".join(info.get("publishers", []))

        return {
            "appid":        appid,
            "name":         info.get("name", f"App {appid}"),
            "developer":    developers or "Unknown",
            "publisher":    publishers or "Unknown",
            "genre":        genres or "Unknown",
            "header_image": info.get("header_image", ""),
            "description":  info.get("short_description", ""),
        }
    except Exception as exc:
        print(f"[steam_api] get_game_details error for {appid}: {exc}")
        return None


# ─────────────────────────────────────────────
# 3.  REVIEW FETCHER
# ─────────────────────────────────────────────
def fetch_reviews(appid: int, count: int = 200, language: str = "english") -> list[dict]:
    """
    Fetch up to *count* reviews for a game using Steam's review API.
    Paginates automatically using cursor-based pagination.

    Each returned dict contains:
      review_text, voted_up, playtime_hours, helpful_votes, date
    """
    url = f"https://store.steampowered.com/appreviews/{appid}"
    reviews: list[dict] = []
    cursor = "*"
    per_page = min(100, count)    # Steam max is 100 per request

    while len(reviews) < count:
        params = {
            "json":           1,
            "num_per_page":   per_page,
            "language":       language,
            "filter":         "recent",
            "purchase_type":  "all",
            "cursor":         cursor,
        }

        try:
            resp = requests.get(url, params=params, headers=HEADERS, timeout=15)
            resp.raise_for_status()
            data = resp.json()
        except Exception as exc:
            print(f"[steam_api] fetch_reviews page error: {exc}")
            break

        if data.get("success") != 1:
            break

        batch = data.get("reviews", [])
        if not batch:
            break   # No more reviews

        for item in batch:
            text = item.get("review", "").strip()
            if not text:
                continue        # Skip blank reviews

            reviews.append({
                "steam_id":       str(item["author"].get("steamid", "")),
                "review_text":    text,
                "voted_up":       bool(item.get("voted_up", True)),
                "playtime_hours": round(item["author"].get("playtime_forever", 0) / 60, 1),
                "helpful_votes":  int(item.get("votes_helpful", 0)),
                "date": datetime.utcfromtimestamp(
                    item.get("timestamp_created", time.time())
                ),
            })

            if len(reviews) >= count:
                break

        # Update cursor for next page
        new_cursor = data.get("cursor", "")
        if not new_cursor or new_cursor == cursor:
            break   # No new cursor — end of reviews
        cursor = new_cursor

        time.sleep(0.3)   # Be polite to Steam's servers

    print(f"[steam_api] Fetched {len(reviews)} reviews for AppID {appid}")
    return reviews

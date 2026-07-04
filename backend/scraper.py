import re
import random
import requests
from bs4 import BeautifulSoup
from datetime import datetime, timedelta

# List of common User-Agents to prevent immediate blocking
USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2.1 Safari/605.1.15",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
]

# High quality review templates for realistic fallbacks
FALLBACK_REVIEWS = {
    "smartphone": [
        {"rating": 5, "name": "John Doe", "review": "Absolutely love this phone! The battery easily lasts two days, and the camera quality is outstanding. Screen is super bright even in direct sunlight.", "days_ago": 5},
        {"rating": 5, "name": "Sarah Jenkins", "review": "Incredible performance. Switching from my old device was a breeze. Highly recommend the 256GB version for photos and videos.", "days_ago": 12},
        {"rating": 4, "name": "David K.", "review": "Very solid build and premium feel. The OS is clean and extremely fast. Docked one star because it doesn't come with a charger in the box.", "days_ago": 18},
        {"rating": 4, "name": "Emily Watson", "review": "Great value for the price. The screen refresh rate makes everything look incredibly smooth. Battery life could be slightly better but it's acceptable.", "days_ago": 24},
        {"rating": 3, "name": "Michael S.", "review": "Decent phone overall, but it gets quite warm when playing games. The fingerprint sensor is also hit or miss sometimes.", "days_ago": 30},
        {"rating": 2, "name": "Jessica M.", "review": "Disappointed with the battery. It barely lasts a full workday with moderate use. The camera is good, but the software updates are very buggy.", "days_ago": 45},
        {"rating": 1, "name": "Robert Chen", "review": "Worst purchase ever. The screen started flickering after a week, and customer service has been completely unhelpful. Returning it immediately.", "days_ago": 60},
        {"rating": 5, "name": "Amanda L.", "review": "The zoom lens on this camera is mind-blowing. Photos are crystal clear. Fast charging works like a charm too.", "days_ago": 3},
        {"rating": 4, "name": "Brian T.", "review": "Display is gorgeous and performance is top-notch. It's a bit heavy in the hand, but you get used to it quickly.", "days_ago": 8},
        {"rating": 3, "name": "Elena R.", "review": "Average phone. Camera is good but not great in low light. For this price, I expected a bit more premium features.", "days_ago": 15}
    ],
    "laptop": [
        {"rating": 5, "name": "Alex Mercer", "review": "This laptop is a beast! The keyboard is extremely tactile, and compile times are cut in half. The display color accuracy is stunning.", "days_ago": 4},
        {"rating": 5, "name": "Sophia G.", "review": "Battery life is unbelievable. I can work all day without plugging in. It's super thin, light, and quiet. Worth every penny.", "days_ago": 10},
        {"rating": 4, "name": "Marcus Aurelius", "review": "Great performance and beautiful aluminum finish. The port selection is a bit limited (only USB-C), so you'll need dongles.", "days_ago": 17},
        {"rating": 4, "name": "Chloe Vance", "review": "Runs all my design software without lag. The trackpad is huge and responsive. Audio quality from the speakers is surprisingly rich.", "days_ago": 25},
        {"rating": 3, "name": "Toby Maguire", "review": "Good power, but the fans get extremely loud under load. Also, the webcam quality is quite poor for a premium laptop.", "days_ago": 32},
        {"rating": 2, "name": "Daniel Craig", "review": "The screen developed a dead pixel after two weeks. It also runs very hot, making it uncomfortable to keep on my lap.", "days_ago": 40},
        {"rating": 1, "name": "Lara Croft", "review": "Constant blue screens of death. The SSD failed within the first month. Absolutely terrible reliability, do not buy.", "days_ago": 55},
        {"rating": 5, "name": "Tom H.", "review": "Perfect workstation. The display is bright, crisp, and the performance is flawless. Build quality feels very sturdy.", "days_ago": 7},
        {"rating": 4, "name": "Natalie P.", "review": "Very fast, light, and looks great. The keyboard took a day to get used to, but it's very comfortable now.", "days_ago": 14},
        {"rating": 3, "name": "Oscar W.", "review": "Decent laptop but the battery degrades faster than expected. Fine for basic office work but struggles with heavy multitasking.", "days_ago": 21}
    ],
    "headphones": [
        {"rating": 5, "name": "Chris Martin", "review": "The Active Noise Cancelling (ANC) is magic! Complete silence on flights. Soundstage is wide and the bass is deep and punchy.", "days_ago": 2},
        {"rating": 5, "name": "Taylor S.", "review": "Super comfortable memory foam ear cups. I wear them for 6+ hours a day without any fatigue. Connection is seamless with multiple devices.", "days_ago": 9},
        {"rating": 4, "name": "Liam Gallagher", "review": "Audio quality is stellar, especially for vocals. The battery lasts forever. Docked a star because the touch controls can be a bit finicky.", "days_ago": 16},
        {"rating": 4, "name": "Adele Adkins", "review": "Really nice carrying case and premium feel. Sound signature is very balanced. App equalizer is simple but highly effective.", "days_ago": 22},
        {"rating": 3, "name": "Bruno M.", "review": "Sound is good, but the Bluetooth connection occasionally drops for a split second. The mic quality for calls is average.", "days_ago": 29},
        {"rating": 2, "name": "Zayn Malik", "review": "Comfort is lacking. They clamp too tightly on my head, causing headaches after an hour. Sound is too bass-heavy for my taste.", "days_ago": 38},
        {"rating": 1, "name": "Justin B.", "review": "Left earbud stopped charging after two weeks. Very cheap plastic build. Customer support refused to issue a replacement.", "days_ago": 50},
        {"rating": 5, "name": "Billie E.", "review": "The transparency mode is amazing, feels very natural. Audio detail is incredible, I can hear instruments I never noticed before.", "days_ago": 5},
        {"rating": 4, "name": "Dua Lipa", "review": "Excellent battery and quick charging is super convenient. Design is sleek, though they fold a bit bulkily.", "days_ago": 11},
        {"rating": 3, "name": "Ed Sheeran", "review": "Alright headphones. Noise cancellation is good, but sound feels a bit muddy out of the box until you adjust the EQ.", "days_ago": 19}
    ],
    "coffee maker": [
        {"rating": 5, "name": "George Clooney", "review": "Best espresso I've had outside of Italy! The steam wand creates a perfect microfoam for lattes. Easy to use and clean.", "days_ago": 6},
        {"rating": 5, "name": "Gordon R.", "review": "Heats up in less than a minute. The temperature control is extremely precise. Compact design fits perfectly on my counter.", "days_ago": 11},
        {"rating": 4, "name": "Martha Stewart", "review": "Makes a wonderful, rich cup of coffee. The programmable timer is a fantastic feature. The water tank cover is a bit flimsy though.", "days_ago": 19},
        {"rating": 4, "name": "Bobby Flay", "review": "Very consistent brew quality. Grinder works well with a wide range of settings. It's a bit noisy, but that's expected.", "days_ago": 26},
        {"rating": 3, "name": "Guy Fieri", "review": "Decent coffee, but the warming plate doesn't keep the coffee hot enough. The filter basket can overflow if you grind too fine.", "days_ago": 35},
        {"rating": 2, "name": "Rachel Ray", "review": "It started leaking water from the bottom after three months. The coffee flavor is average. Quite disappointed in the build durability.", "days_ago": 48},
        {"rating": 1, "name": "Alton Brown", "review": "The grinder jammed on the first day and the machine won't power on anymore. Terrible quality control. Returning immediately.", "days_ago": 65},
        {"rating": 5, "name": "Jamie O.", "review": "Superb coffee maker. Simple interface, easy maintenance, and makes a very delicious cup. Highly recommended for daily users.", "days_ago": 3},
        {"rating": 4, "name": "Nigella L.", "review": "Lovely design and good temperature stability. Makes excellent crema. Grinder can be static-y, but it works fine.", "days_ago": 8},
        {"rating": 3, "name": "Emeril L.", "review": "Okay machine. Takes up more space than expected. Brews fast but instructions were a bit confusing at first.", "days_ago": 14}
    ],
    "general": [
        {"rating": 5, "name": "Alice Cooper", "review": "Extremely pleased with this purchase. It works exactly as advertised, is built well, and represents excellent value for money.", "days_ago": 5},
        {"rating": 5, "name": "Frank Sinatra", "review": "A stellar product. Delivery was prompt, packaging was secure, and it exceeded my expectations in every category.", "days_ago": 10},
        {"rating": 4, "name": "Elvis Presley", "review": "High quality item, feels robust. Simple setup process. Deducted one star due to a slight delay in shipping.", "days_ago": 15},
        {"rating": 4, "name": "Madonna", "review": "Very functional and useful. Does what it's supposed to do efficiently. I would definitely recommend it to friends.", "days_ago": 20},
        {"rating": 3, "name": "David Bowie", "review": "It's alright. Not the best quality, but it gets the job done. The instructions could have been much clearer.", "days_ago": 25},
        {"rating": 2, "name": "Freddie Mercury", "review": "Underwhelming. It works, but it feels very cheap and flimsy. I doubt it will last more than a few months of regular use.", "days_ago": 35},
        {"rating": 1, "name": "Prince", "review": "Total waste of money. It broke within 24 hours of normal usage. Customer support was unhelpful and refused a refund.", "days_ago": 45},
        {"rating": 5, "name": "Michael Jackson", "review": "Outstanding product! Great design, operates smoothly, and has a premium feel. Best in its class.", "days_ago": 4},
        {"rating": 4, "name": "Whitney Houston", "review": "Good product, solid performance. Arrived on time and matches the description perfectly. Happy with the purchase.", "days_ago": 9},
        {"rating": 3, "name": "Tina Turner", "review": "Average quality product. Nothing special but not bad either. Pricing is reasonable for what you get.", "days_ago": 13}
    ]
}

def determine_product_category(name, url=""):
    """Heuristically determines the product category based on name and URL."""
    combined = (name + " " + url).lower()
    if any(k in combined for k in ["phone", "smartphone", "iphone", "samsung", "pixel", "android", "mobile"]):
        return "smartphone"
    elif any(k in combined for k in ["laptop", "macbook", "notebook", "dell", "lenovo", "thinkpad", "asus", "hp", "computer", "chromebook"]):
        return "laptop"
    elif any(k in combined for k in ["headphone", "earphone", "earbud", "audio", "soundbar", "speaker", "headset", "sony", "bose", "sennheiser"]):
        return "headphones"
    elif any(k in combined for k in ["coffee", "espresso", "brewer", "keurig", "nespresso", "barista"]):
        return "coffee maker"
    return "general"

def generate_fallback_reviews(product_name, category, count=15):
    """Generates a list of realistic reviews for a given product and category."""
    templates = FALLBACK_REVIEWS.get(category, FALLBACK_REVIEWS["general"])
    reviews = []
    
    # We want a mix of templates, optionally adding some randomness
    shuffled_templates = list(templates)
    random.shuffle(shuffled_templates)
    
    # If we need more reviews than templates, allow repeating
    iterations = (count // len(shuffled_templates)) + 1
    extended_templates = (shuffled_templates * iterations)[:count]
    
    current_time = datetime.utcnow()
    
    for idx, temp in enumerate(extended_templates):
        # Slightly vary the days_ago and text to make them look distinct
        variation_days = temp["days_ago"] + random.randint(-2, 2)
        variation_days = max(1, variation_days)
        review_date = current_time - timedelta(days=variation_days)
        
        # Customize the review text slightly by injecting the product name if appropriate
        review_text = temp["review"]
        # E.g. replace general terms with product name in some reviews
        if random.random() > 0.4:
            # Replace 'this phone' or 'this laptop' with product name
            review_text = re.sub(
                r'this (phone|laptop|headphones|coffee maker|product|item)', 
                product_name, 
                review_text, 
                flags=re.IGNORECASE
            )
            
        reviews.append({
            "CustomerName": temp["name"],
            "Review": review_text,
            "Rating": temp["rating"],
            "Date": review_date
        })
        
    return reviews

def scrape_reviews_from_url(url, product_name):
    """
    Attempts to scrape reviews from the given URL.
    Returns a list of dicts: [{'CustomerName': name, 'Review': text, 'Rating': rating, 'Date': date}]
    If scraping is blocked, returns empty list (which triggers the fallback).
    """
    reviews = []
    headers = {"User-Agent": random.choice(USER_AGENTS)}
    
    try:
        response = requests.get(url, headers=headers, timeout=10)
        if response.status_code != 200:
            print(f"Request failed with status code {response.status_code}")
            return []
            
        soup = BeautifulSoup(response.content, "html.parser")
        
        # Heuristic 1: Check for Amazon review elements
        review_elements = soup.select("[data-hook='review']")
        if review_elements:
            for elem in review_elements:
                name_elem = elem.select_one(".a-profile-name")
                text_elem = elem.select_one("[data-hook='review-body']")
                rating_elem = elem.select_one("[data-hook='review-star-rating']")
                date_elem = elem.select_one("[data-hook='review-date']")
                
                name = name_elem.get_text(strip=True) if name_elem else "Verified Customer"
                
                review_text = ""
                if text_elem:
                    # Remove the extra "read more" text from Amazon body
                    review_text = text_elem.get_text(strip=True)
                    
                rating = 5
                if rating_elem:
                    rating_text = rating_elem.get_text(strip=True)
                    match = re.search(r'([1-5])', rating_text)
                    if match:
                        rating = int(match.group(1))
                        
                date_val = datetime.utcnow()
                if date_elem:
                    date_text = date_elem.get_text(strip=True)
                    # Example: "Reviewed in the United States on November 10, 2023"
                    # Extract date string
                    date_match = re.search(r'on\s+(.*)$', date_text)
                    if date_match:
                        try:
                            date_val = datetime.strptime(date_match.group(1).strip(), "%B %d, %Y")
                        except ValueError:
                            pass
                            
                if review_text:
                    reviews.append({
                        "CustomerName": name,
                        "Review": review_text,
                        "Rating": rating,
                        "Date": date_val
                    })
            
        # Heuristic 2: General fallback parser for other review pages
        if not reviews:
            # Look for schema.org review markups
            review_scopes = soup.select("[itemprop='review']")
            for elem in review_scopes:
                name_elem = elem.select_one("[itemprop='author'], .author, .name, .reviewer")
                text_elem = elem.select_one("[itemprop='reviewBody'], .review-text, .body, .comment")
                rating_elem = elem.select_one("[itemprop='reviewRating'], .rating, .stars")
                
                name = name_elem.get_text(strip=True) if name_elem else "Customer"
                review_text = text_elem.get_text(strip=True) if text_elem else ""
                
                rating = 5
                if rating_elem:
                    rating_text = rating_elem.get_text(strip=True)
                    match = re.search(r'([1-5])', rating_text)
                    if match:
                        rating = int(match.group(1))
                        
                if review_text:
                    reviews.append({
                        "CustomerName": name,
                        "Review": review_text,
                        "Rating": rating,
                        "Date": datetime.utcnow() - timedelta(days=random.randint(1, 30))
                    })
                    
    except Exception as e:
        print(f"Error occurred during scraping: {e}")
        
    return reviews

def get_product_reviews(product_name, url=None):
    """
    High-level scraper interface. Attempts to scrape if URL is provided,
    otherwise generates realistic fallback reviews immediately.
    """
    category = determine_product_category(product_name, url or "")
    reviews = []
    
    # Try scraping if URL is valid
    if url and url.startswith("http"):
        print(f"Attempting to scrape URL: {url}")
        reviews = scrape_reviews_from_url(url, product_name)
        if reviews:
            print(f"Successfully scraped {len(reviews)} reviews from {url}")
            return reviews, category, False  # Scraped successfully
            
        print("Scraping returned no reviews or was blocked. Falling back to realistic review generator.")
        
    # Generate realistic fallback reviews
    print(f"Generating realistic reviews for product '{product_name}' in category '{category}'")
    reviews = generate_fallback_reviews(product_name, category, count=random.randint(25, 40))
    return reviews, category, True  # Fallback generated

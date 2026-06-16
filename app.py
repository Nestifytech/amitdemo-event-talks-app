import re
import time
import requests
import feedparser
from datetime import datetime
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

# Cache setup to avoid hitting Google's feed server too frequently
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_DURATION = 600  # 10 minutes
cache = {
    "data": None,
    "last_updated": 0
}

def strip_html(text):
    """Utility to strip HTML tags for plain text summaries (e.g. for tweets)."""
    # Replace common HTML block tags with spaces first to avoid mashed words
    clean = re.sub(r'</?(p|div|h3|h4|br|li|ul|ol)[^>]*>', ' ', text)
    clean = re.sub(r'<[^>]+>', '', clean)
    clean = re.sub(r'\s+', ' ', clean)
    return clean.strip()

def parse_release_notes(feed_content):
    """Parses Atom XML feed and splits daily releases into individual update items."""
    feed = feedparser.parse(feed_content)
    parsed_updates = []
    
    for entry in feed.entries:
        title_date = entry.get('title', 'Unknown Date')
        updated_raw = entry.get('updated', '')
        
        # Parse publication date
        iso_date = updated_raw
        formatted_date = title_date
        try:
            # e.g., '2026-06-15T00:00:00-07:00'
            # Remove timezone for simpler standard ISO parsing if needed
            cleaned_date = updated_raw.split('-')[0] if '-' in updated_raw and 'T' in updated_raw else updated_raw
            if len(cleaned_date.split(':')) > 2:
                # remove timezone offset if it has one (e.g. +05:30)
                cleaned_date = re.sub(r'[+-]\d\d:\d\d$', '', updated_raw)
            
            dt = datetime.fromisoformat(cleaned_date)
            formatted_date = dt.strftime('%B %d, %Y')
            iso_date = dt.strftime('%Y-%m-%d')
        except Exception:
            # If standard parser fails, try parsing feed format, or fallback
            pass
            
        link = entry.get('link', 'https://cloud.google.com/bigquery/docs/release-notes')
        
        # Get content body
        content_html = ""
        if 'content' in entry and len(entry.content) > 0:
            content_html = entry.content[0].value
        elif 'summary' in entry:
            content_html = entry.summary
            
        # Parse content by <h3> headers to get individual updates
        parts = re.split(r'<h3>(.*?)</h3>', content_html)
        
        if len(parts) <= 1:
            # No h3 tags found, treat the entire entry as a single update
            category = "General"
            text_lower = content_html.lower()
            if "feature" in text_lower:
                category = "Feature"
            elif "fix" in text_lower:
                category = "Fix"
            elif "deprecat" in text_lower:
                category = "Deprecation"
            elif "change" in text_lower or "modify" in text_lower:
                category = "Changed"
                
            clean_text = content_html.strip()
            plain_summary = strip_html(clean_text)
            tweet_summary = plain_summary[:130] + "..." if len(plain_summary) > 130 else plain_summary
            
            parsed_updates.append({
                "id": f"{entry.get('id', 'item')}_gen",
                "date": formatted_date,
                "iso_date": iso_date,
                "category": category,
                "content": clean_text,
                "link": link,
                "tweet_text": f"BigQuery Update ({formatted_date}) - {category}: {tweet_summary}"
            })
        else:
            # h3 tags exist!
            prefix = parts[0].strip()
            # If there's content before the first h3, emit it as "General"
            if prefix and len(strip_html(prefix).strip()) > 5:
                plain_prefix = strip_html(prefix)
                tweet_summary = plain_prefix[:130] + "..." if len(plain_prefix) > 130 else plain_prefix
                parsed_updates.append({
                    "id": f"{entry.get('id', 'item')}_prefix",
                    "date": formatted_date,
                    "iso_date": iso_date,
                    "category": "General",
                    "content": prefix,
                    "link": link,
                    "tweet_text": f"BigQuery Update ({formatted_date}): {tweet_summary}"
                })
                
            # Step through headings and their matching content block
            for i in range(1, len(parts), 2):
                category = parts[i].strip()
                content = parts[i+1].strip() if i+1 < len(parts) else ""
                
                if not content:
                    continue
                
                plain_content = strip_html(content)
                tweet_summary = plain_content[:130] + "..." if len(plain_content) > 130 else plain_content
                
                # Setup specific anchor link if possible
                anchor = title_date.replace(' ', '_').replace(',', '')
                item_link = f"https://docs.cloud.google.com/bigquery/docs/release-notes#{anchor}"
                
                parsed_updates.append({
                    "id": f"{entry.get('id', 'item')}_{category.lower()}_{i}",
                    "date": formatted_date,
                    "iso_date": iso_date,
                    "category": category,
                    "content": content,
                    "link": item_link,
                    "tweet_text": f"BigQuery Update ({formatted_date}) - {category}: {tweet_summary}"
                })
                
    return {
        "title": feed.feed.get('title', 'BigQuery Release Notes'),
        "link": feed.feed.get('link', 'https://cloud.google.com/bigquery/docs/release-notes'),
        "updated": feed.feed.get('updated', datetime.now().isoformat()),
        "updates": parsed_updates
    }

def fetch_feed_data(force_refresh=False):
    """Fetches feed data with caching layer support."""
    global cache
    now = time.time()
    
    if not force_refresh and cache["data"] and (now - cache["last_updated"] < CACHE_DURATION):
        return cache["data"], "cached"
        
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        
        parsed_data = parse_release_notes(response.content)
        
        # Save to cache
        cache["data"] = parsed_data
        cache["last_updated"] = now
        return parsed_data, "fresh"
        
    except Exception as e:
        # Fallback to cache on error
        if cache["data"]:
            return cache["data"], f"fallback_cached (Error: {str(e)})"
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        data, status = fetch_feed_data(force_refresh=force_refresh)
        return jsonify({
            "success": True,
            "status": status,
            "data": data
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e),
            "message": "Failed to fetch release notes feed. Please verify internet connectivity."
        }), 500

if __name__ == '__main__':
    # Start flask server locally
    app.run(debug=True, port=5000)

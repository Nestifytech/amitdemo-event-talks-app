# BigQuery Release Notes Explorer 🚀

A premium, modern web dashboard to fetch, visualize, search, and share official Google Cloud BigQuery Release Notes. Built with **Python Flask** on the backend and **vanilla HTML5, CSS3, and JavaScript (ES6+)** on the frontend.

---

## 🎨 Features

- **Granular Update Parsing**: Google Cloud groups release notes by day. The backend splits these notes by header types (`<h3>` e.g., `Feature`, `Fix`, `Deprecation`, `Changed`) so you can explore, filter, and share individual items.
- **Interactive Analytics (Chart.js)**:
  - **Trends over Time**: Tracks the frequency of BigQuery updates month-by-month.
  - **Category Breakdown**: Displays the distribution of releases by type.
- **Advanced Real-Time Filtering**:
  - Live full-text search with query matching term highlighting.
  - Filter notes using interactive category pills.
  - Chronological sorting (Newest/Oldest first).
- **Integrated X / Twitter Composer**:
  - Click the **Tweet** action on any release note card to load it directly into a sidebar editor.
  - Live character counts and length validation check against X's 280-character limit.
  - Direct sharing via Twitter's Web Intent system.
- **Premium Design & Aesthetics**:
  - Modern glassmorphism panels.
  - Built-in Dark Mode (default) and Light Mode switcher (with automatic chart theme updates).
  - Responsive layout optimized for mobile, tablet, and desktop screens.
- **Caching Layer**: 10-minute caching layer to ensure fast page loads and prevent rate-limiting from Google feeds, with a manual refresh override.

---

## 📂 Project Directory Structure

- [requirements.txt](file:///C:/Users/AMIT%20KUMAR/AppData/Local/agy/bin/bq-releases-notes/requirements.txt) - List of Python dependencies.
- [app.py](file:///C:/Users/AMIT%20KUMAR/AppData/Local/agy/bin/bq-releases-notes/app.py) - Flask server, caching logic, and feed parser.
- **`templates/`**
  - [index.html](file:///C:/Users/AMIT%20KUMAR/AppData/Local/agy/bin/bq-releases-notes/templates/index.html) - Application frontend structure.
- **`static/`**
  - **`css/`**
    - [styles.css](file:///C:/Users/AMIT%20KUMAR/AppData/Local/agy/bin/bq-releases-notes/static/css/styles.css) - App styles, variables, light/dark mode themes.
  - **`js/`**
    - [app.js](file:///C:/Users/AMIT%20KUMAR/AppData/Local/agy/bin/bq-releases-notes/static/js/app.js) - Client API fetcher, live search, composer, and Chart.js configs.
- [.gitignore](file:///C:/Users/AMIT%20KUMAR/AppData/Local/agy/bin/bq-releases-notes/.gitignore) - Git exclusions rules.

---

## ⚙️ How to Setup and Run

### Prerequisites
Make sure you have **Python 3.x** and **Git** installed on your system.

### 1. Clone & Navigate
Navigate to your workspace directory:
```bash
cd C:\Users\AMIT KUMAR\AppData\Local\agy\bin\bq-releases-notes
```

### 2. Install Dependencies
Install the required packages:
```bash
pip install -r requirements.txt
```

### 3. Start the Server
Run the Flask server:
```bash
python app.py
```
*Note: In some Windows systems, you may need to use `py app.py` instead.*

### 4. Access the App
Open your web browser and navigate to:
👉 **[http://127.0.0.1:5000/](http://127.0.0.1:5000/)**

---

## ☁️ Pushing Updates to GitHub

This repository is connected to GitHub. If you make modifications, you can push them with:
```bash
git add .
git commit -m "Your update message"
git push origin master
```
The repository is hosted at: [https://github.com/Nestifytech/amitdemo-event-talks-app](https://github.com/Nestifytech/amitdemo-event-talks-app)

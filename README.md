# Jaishil Tally Automation Suite

A professional automation suite designed to streamline data processing and reporting for Jaishil Sulphur & Chemical Industries. This tool consolidates complex Tally reports and cleans messy exported spreadsheets, drastically reducing manual data entry time.

## 🚀 Features
* **Report Consolidator**: Automatically process and consolidate Tally exports including:
    * Profit & Loss Statements (Consolidates branch data side-by-side)
    * Stock Valuation Reports
    * Slurry Production Records
    * Debtors Ageing Reports
* **Data Cleaner**: Standardizes and cleans raw Tally exports:
    * Sales & Purchase registers
    * Stock summaries
    * Journal Vouchers (JV)
    * Sundry Creditors reports

## 🛠 Tech Stack
* **Frontend**: React.js with Tailwind CSS
* **Backend**: Flask (Python)
* **Data Processing**: Pandas, OpenPyXL

## 📂 Project Structure
* `app.py`: The main Flask server handling API requests and consolidation logic.
* `cleaner.py`: The specialized data cleaning module for raw spreadsheet exports.
* `Jaishil-tally-automation-suite/`: Contains the React frontend application.
* `requirements.txt`: Project dependencies for cloud deployment.

## 🚀 Deployment
This application is designed to be deployed using a split-stack architecture:

1. **Backend**: Deploy on **Render** (or any WSGI-compatible cloud provider).
    * Set Start Command: `gunicorn app:app`
2. **Frontend**: Deploy on **Vercel**.
    * Set Root Directory: `Jaishil-tally-automation-suite`
    * Environment Variable: Ensure `REACT_APP_API_URL` is pointed to your live Render backend URL.

## ⚙️ How to run locally (For Development)
1. **Backend**:
  
   pip install -r requirements.txt
   python app.py

2. **Frontend**:

    cd Jaishil-tally-automation-suite
    npm install
    npm run dev
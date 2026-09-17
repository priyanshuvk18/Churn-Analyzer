# Project Setup Instructions

It appears your system is missing the necessary database software to run this project. You have two options to proceed:

## Option 1: Install Docker (Recommended)

This is the easiest way because the project is already configured to run with Docker.

1.  **Download & Install Docker Desktop** for Windows: [https://www.docker.com/products/docker-desktop/](https://www.docker.com/products/docker-desktop/)
2.  **Start Docker Desktop** and wait for the engine to start.
3.  Open a terminal in the project directory and run:
    ```powershell
    docker-compose up -d
    ```
    This will automatically start the application services with the correct settings.

## Option 2: Manual Installation

If you cannot use Docker, you must install the databases manually.

### 1. SQLite Setup
1.  **Create the data directory** if it does not already exist.
2.  **Configure `.env`**:
    Set the SQLite database path used by the server.
    ```properties
    SQLITE_DB_PATH=./data/churn.db
    ```

### 2. MongoDB Setup
1.  **Install MongoDB Community Server**: [https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)
2.  **Start the MongoDB Service**.
3.  **Configure `.env`**:
    Update `MONGODB_URI` if your settings differ from the default.
    ```properties
    MONGODB_URI=mongodb://localhost:27017/churn_analyzer
    ```

## Connecting to the Database
Once your database file is available, the application will connect automatically using the path in your `.env` file.

To inspect the data, you can use:
*   **VS Code Extensions**: "Database Client" or "MongoDB for VS Code"
*   **External Tools**: DBeaver or MongoDB Compass.

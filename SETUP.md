# Project Setup Instructions

The application requires a MySQL database. You can run one locally or use a managed MySQL service.

## Option 1: Install Docker (Recommended)

Install Docker Desktop for Windows, then start a MySQL 8+ database container or use your provider's MySQL service. Configure the application with a `DATABASE_URL` pointing to that database.

1.  **Download & Install Docker Desktop** for Windows: [https://www.docker.com/products/docker-desktop/](https://www.docker.com/products/docker-desktop/)
2.  **Start Docker Desktop** and wait for the engine to start.
3.  Open a terminal in the project directory and run:
    ```powershell
    docker run --name churn-mysql -e MYSQL_ROOT_PASSWORD=change-this-local-password -e MYSQL_DATABASE=churn_analyzer -p 3306:3306 -d mysql:8
    ```
    This starts only MySQL. For a locally running app, set `DATABASE_URL=mysql://root:change-this-local-password@localhost:3306/churn_analyzer` in `.env`, then start the app with `npm run dev`. Do not use the example password in production.

## Option 2: Install MySQL manually

1. Install MySQL 8+ and create the application database:
    ```bash
    mysql -u root -p -e "CREATE DATABASE churn_analyzer;"
    ```
2. Set the MySQL connection URL in `.env`:
    ```properties
    DATABASE_URL=mysql://your_username:your_password@localhost:3306/churn_analyzer
    ```

The application creates its tables at startup. Keep your database URL private.
URL-encode special characters in the username or password when placing them in `DATABASE_URL`.

To inspect the data, use a MySQL client such as MySQL Workbench, DBeaver, or the `mysql` command-line client.

@echo off
:: Deployment script for Quillify using Docker Compose
cls

echo "DOCKER DOWN: Stopping and removing containers..."
docker compose down --remove-orphans

echo.
echo "DOCKER BUILD: Building services..."
docker compose build

echo.
echo "DOCKER UP: Starting services in detached mode..."
docker compose up -d

echo.
echo "DOCKER PS: Verifying container status..."
docker compose ps

echo.
echo "FOLLOWING LOGS (Ctrl+C to exit logs)"
echo "Backend: http://localhost:8000"
echo "Frontend: http://localhost:3000"
docker compose logs -f
